import type {
  JobCategory,
  JobMarketResponse,
  JobSortOption,
  JobSource,
  LiveJob,
  TrendingSkillStat,
  WorkModeFilter,
} from "../shared/jobMarketTypes.ts";

const CACHE_TTL_MS = 90_000;
const REFRESH_COOLDOWN_MS = 15_000;
const FETCH_TIMEOUT_MS = 6_500;

interface FeedCacheEntry {
  jobs: LiveJob[];
  sourcesOnline: JobSource[];
  fetchedAt: number;
}

let feedCache: FeedCacheEntry | null = null;
let lastForcedRefreshAt = 0;
let inflightRefresh: Promise<FeedCacheEntry> | null = null;

function sanitizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(input: string): string {
  const named: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&apos;": "'",
    "&nbsp;": " ",
    "&ndash;": "-",
    "&mdash;": "--",
    "&rsquo;": "'",
    "&lsquo;": "'",
    "&rdquo;": '"',
    "&ldquo;": '"',
    "&bull;": "•",
  };

  return input
    .replace(/&(amp|lt|gt|quot|apos|nbsp|ndash|mdash|rsquo|lsquo|rdquo|ldquo|bull|#39);/gi, (m) => {
      return named[m.toLowerCase()] ?? m;
    })
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code >= 32 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : " ";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code >= 32 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : " ";
    });
}

function htmlToCleanParagraphs(rawHtml: unknown): string[] {
  if (typeof rawHtml !== "string" || !rawHtml.trim()) return [];

  // Run entity decoding first if feeds double-encoded HTML tags (&lt;p&gt;)
  let text = rawHtml.includes("&lt;") ? decodeHtmlEntities(rawHtml) : rawHtml;

  text = text
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|section|article|h[1-6]|tr)>/gi, "\n\n")
    .replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<\/li>/gi, "")
    .replace(/<[^>]+>/g, " ");

  text = decodeHtmlEntities(text);

  const rawBlocks = text
    .split(/\n{2,}|\r\n\r\n/)
    .map((block) =>
      block
        .split("\n")
        .map((line) => line.replace(/[ \t]+/g, " ").trim())
        .filter(Boolean)
        .join("\n")
    )
    .filter((block) => block.length > 0);

  const deduped: string[] = [];
  for (const block of rawBlocks) {
    if (deduped.length >= 28) break;
    if (deduped[deduped.length - 1] !== block) {
      deduped.push(block);
    }
  }
  return deduped;
}

function stripToPlainLine(raw: unknown, maxLen = 220): string {
  if (typeof raw !== "string") return "";
  const paragraphs = htmlToCleanParagraphs(raw);
  const joined = paragraphs.join(" ").replace(/\s+/g, " ").trim();
  if (!joined) return "";
  return joined.length > maxLen ? `${joined.slice(0, maxLen - 3).trimEnd()}...` : joined;
}

function parseTimestampMs(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    // Epoch seconds vs ms
    return raw > 1e12 ? raw : raw * 1000;
  }
  if (typeof raw === "string" && raw.trim()) {
    const asNum = Number(raw);
    if (Number.isFinite(asNum) && asNum > 1e8) {
      return asNum > 1e12 ? asNum : asNum * 1000;
    }
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed)) return parsed;
  }
  return Date.now();
}

function formatMoney(amount: number, currency = "USD"): string {
  const cur = (currency || "USD").toUpperCase();
  const symbol = cur === "EUR" ? "€" : cur === "GBP" ? "£" : cur === "USD" ? "$" : `${cur} `;
  if (amount >= 1000) {
    return `${symbol}${Math.round(amount / 1000)}k`;
  }
  return `${symbol}${Math.round(amount)}`;
}

function toAnnualUsdEstimate(amount: number, currency = "USD", period = "yearly"): number {
  let annual = amount;
  const p = period.toLowerCase();
  if (p.includes("hour")) annual = amount * 2080;
  else if (p.includes("month")) annual = amount * 12;
  else if (p.includes("week")) annual = amount * 52;

  const cur = currency.toUpperCase();
  if (cur === "EUR") annual *= 1.08;
  else if (cur === "GBP") annual *= 1.27;
  else if (cur === "CHF") annual *= 1.13;
  else if (cur === "CAD") annual *= 0.72;
  else if (cur === "AUD") annual *= 0.65;
  else if (cur === "SEK") annual *= 0.093;
  else if (cur === "NOK") annual *= 0.091;
  else if (cur === "DKK") annual *= 0.145;
  else if (cur === "PLN") annual *= 0.25;
  else if (cur === "INR") annual *= 0.012;
  else if (cur === "JPY") annual *= 0.0065;
  return Math.round(annual);
}

function formatSalaryRange(
  minRaw: unknown,
  maxRaw: unknown,
  currency = "USD",
  period = "yearly",
  fallbackText?: unknown
): { label: string; minUsd: number | null } {
  const min = typeof minRaw === "number" && Number.isFinite(minRaw) && minRaw > 0 ? minRaw : 0;
  const max = typeof maxRaw === "number" && Number.isFinite(maxRaw) && maxRaw > 0 ? maxRaw : 0;

  if (min > 0 || max > 0) {
    const low = min || max;
    const high = max >= min ? max : min;
    const suffix = period.toLowerCase().includes("hour")
      ? " / hr"
      : period.toLowerCase().includes("month")
      ? " / mo"
      : " / yr";
    const label =
      low === high
        ? `${formatMoney(low, currency)}${suffix}`
        : `${formatMoney(low, currency)} - ${formatMoney(high, currency)}${suffix}`;
    return {
      label,
      minUsd: toAnnualUsdEstimate(low, currency, period),
    };
  }

  if (typeof fallbackText === "string" && fallbackText.trim()) {
    const clean = decodeHtmlEntities(fallbackText.trim());
    const numMatch = clean.replace(/,/g, "").match(/\$?\s*(\d{2,6})/);
    let minUsd: number | null = null;
    if (numMatch) {
      let val = Number(numMatch[1]);
      if (val > 0 && val < 400 && !clean.toLowerCase().includes("hr")) {
        val *= 1000;
      }
      if (val >= 20000) minUsd = val;
    }
    return { label: clean.slice(0, 48), minUsd };
  }

  return { label: "Competitive", minUsd: null };
}

function classifyJobCategory(
  title: string,
  tags: string[],
  rawCategories: string[] = []
): Exclude<JobCategory, "All"> {
  const hay = `${title} ${tags.join(" ")} ${rawCategories.join(" ")}`.toLowerCase();

  if (/\b(ai|llm|ml|machine learning|deep learning|data scientist|data engineer|nlp|pytorch|tensorflow|analytics|genai)\b/.test(hay)) {
    return "AI & Data";
  }
  if (/\b(security|cyber|infosec|pentest|soc |appsec|qa\b|quality assurance|test engineer|sdet)\b/.test(hay)) {
    return "Security & QA";
  }
  if (/\b(frontend|front-end|react|vue|angular|next\.?js|ui developer|css|tailwind)\b/.test(hay)) {
    return "Frontend & UI";
  }
  if (/\b(backend|back-end|devops|sre|cloud|aws|gcp|azure|kubernetes|docker|infrastructure|platform engineer|golang|rust|java|microservices)\b/.test(hay)) {
    return "Backend & Cloud";
  }
  if (/\b(product manager|product designer|ux|ui\/ux|figma|design|scrum|project manager)\b/.test(hay)) {
    return "Product & Design";
  }
  if (/\b(software|developer|engineer|full.?stack|mobile|ios|android|typescript|python|node)\b/.test(hay)) {
    return "Software Engineering";
  }
  return "Other";
}

function normalizeJobType(raw: unknown): string {
  const text = String(Array.isArray(raw) ? raw[0] ?? "" : raw ?? "").toLowerCase();
  if (text.includes("part")) return "Part-Time";
  if (text.includes("contract") || text.includes("freelance")) return "Contract";
  if (text.includes("intern") || text.includes("werkstudent") || text.includes("student")) return "Internship";
  return "Full-Time";
}

function normalizeSkills(rawTags: unknown[], title: string): string[] {
  const skipTags = new Set([
    "all",
    "remote",
    "full-time",
    "full time",
    "digital nomad",
    "exec",
    "senior",
    "junior",
    "entry-level",
    "usa",
    "europe",
    "worldwide",
    "anywhere",
  ]);
  const seen = new Set<string>();
  const out: string[] = [];

  for (const tag of rawTags) {
    if (typeof tag !== "string") continue;
    const clean = decodeHtmlEntities(tag).trim();
    if (!clean || clean.length > 26 || clean.length < 2) continue;
    const lower = clean.toLowerCase();
    if (skipTags.has(lower) || seen.has(lower)) continue;
    seen.add(lower);
    out.push(clean);
    if (out.length >= 6) break;
  }

  if (out.length === 0) {
    const inferredKeywords = [
      "AI",
      "Python",
      "React",
      "TypeScript",
      "Node.js",
      "AWS",
      "Kubernetes",
      "Java",
      "Go",
      "SQL",
      "Product",
      "Design",
    ];
    for (const kw of inferredKeywords) {
      if (title.toLowerCase().includes(kw.toLowerCase())) {
        out.push(kw);
      }
      if (out.length >= 4) break;
    }
  }

  return out;
}

async function fetchJsonWithTimeout(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "PrepAI-JobMarket/1.0 (+https://prepai.app)",
        Accept: "application/json",
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Upstream ${url} returned HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJobicyJobs(): Promise<LiveJob[]> {
  const payload = (await fetchJsonWithTimeout("https://jobicy.com/api/v2/remote-jobs?count=40")) as {
    jobs?: Record<string, unknown>[];
  };
  const items = Array.isArray(payload?.jobs) ? payload.jobs : [];
  const results: LiveJob[] = [];

  for (const item of items) {
    const applyUrl = sanitizeHttpUrl(item.url);
    const title = decodeHtmlEntities(String(item.jobTitle ?? "")).trim();
    const company = decodeHtmlEntities(String(item.companyName ?? "")).trim();
    if (!applyUrl || !title || !company) continue;

    const industryList = Array.isArray(item.jobIndustry) ? item.jobIndustry.map(String) : [];
    const skills = normalizeSkills(industryList, title);
    const postedEpoch = parseTimestampMs(item.pubDate);
    const { label: salary, minUsd } = formatSalaryRange(
      item.salaryMin,
      item.salaryMax,
      typeof item.salaryCurrency === "string" ? item.salaryCurrency : "USD",
      typeof item.salaryPeriod === "string" ? item.salaryPeriod : "yearly"
    );
    const paragraphs = htmlToCleanParagraphs(item.jobDescription);
    const excerpt =
      stripToPlainLine(item.jobExcerpt, 210) ||
      (paragraphs[0] ? paragraphs[0].slice(0, 210) : `${title} role at ${company}.`);

    results.push({
      id: `jobicy-${String(item.id ?? `${company}-${title}`)}`,
      title,
      company,
      companyLogo: sanitizeHttpUrl(item.companyLogo),
      location: decodeHtmlEntities(String(item.jobGeo || "Remote Worldwide")).trim() || "Remote Worldwide",
      remote: true,
      jobType: normalizeJobType(item.jobType),
      category: classifyJobCategory(title, skills, industryList),
      salary,
      salaryMinUsd: minUsd,
      skills,
      excerpt,
      descriptionParagraphs: paragraphs.length > 0 ? paragraphs : [excerpt],
      applyUrl,
      source: "Jobicy",
      postedAt: new Date(postedEpoch).toISOString(),
      postedEpoch,
    });
  }
  return results;
}

async function fetchRemotiveJobs(): Promise<LiveJob[]> {
  const payload = (await fetchJsonWithTimeout("https://remotive.com/api/remote-jobs?limit=40")) as {
    jobs?: Record<string, unknown>[];
  };
  const items = Array.isArray(payload?.jobs) ? payload.jobs : [];
  const results: LiveJob[] = [];

  for (const item of items) {
    const applyUrl = sanitizeHttpUrl(item.url);
    const title = decodeHtmlEntities(String(item.title ?? "")).trim();
    const company = decodeHtmlEntities(String(item.company_name ?? "")).trim();
    if (!applyUrl || !title || !company) continue;

    const tags = Array.isArray(item.tags) ? item.tags.map(String) : [];
    const categoryHint = typeof item.category === "string" ? [item.category] : [];
    const skills = normalizeSkills(tags, title);
    const postedEpoch = parseTimestampMs(item.publication_date);
    const { label: salary, minUsd } = formatSalaryRange(0, 0, "USD", "yearly", item.salary);
    const paragraphs = htmlToCleanParagraphs(item.description);
    const excerpt =
      paragraphs[0]?.slice(0, 210) || `${title} opening at ${company} (${categoryHint[0] || "Remote"}).`;

    results.push({
      id: `remotive-${String(item.id ?? `${company}-${title}`)}`,
      title,
      company,
      companyLogo: sanitizeHttpUrl(item.company_logo_url || item.company_logo),
      location:
        decodeHtmlEntities(String(item.candidate_required_location || "Remote Worldwide")).trim() ||
        "Remote Worldwide",
      remote: true,
      jobType: normalizeJobType(item.job_type),
      category: classifyJobCategory(title, skills, categoryHint),
      salary,
      salaryMinUsd: minUsd,
      skills,
      excerpt,
      descriptionParagraphs: paragraphs.length > 0 ? paragraphs : [excerpt],
      applyUrl,
      source: "Remotive",
      postedAt: new Date(postedEpoch).toISOString(),
      postedEpoch,
    });
  }
  return results;
}

async function fetchHimalayasJobs(): Promise<LiveJob[]> {
  const payload = (await fetchJsonWithTimeout("https://himalayas.app/jobs/api?limit=35")) as {
    jobs?: Record<string, unknown>[];
  };
  const items = Array.isArray(payload?.jobs) ? payload.jobs : [];
  const results: LiveJob[] = [];

  for (const item of items) {
    const applyUrl = sanitizeHttpUrl(item.applicationLink || item.guid);
    const title = decodeHtmlEntities(String(item.title ?? "")).trim();
    const company = decodeHtmlEntities(String(item.companyName ?? "")).trim();
    if (!applyUrl || !title || !company) continue;

    const cats = Array.isArray(item.categories) ? item.categories.map(String) : [];
    const parentCats = Array.isArray(item.parentCategories) ? item.parentCategories.map(String) : [];
    const skills = normalizeSkills(
      cats.map((c) => c.replace(/-/g, " ")),
      title
    );
    const postedEpoch = parseTimestampMs(item.pubDate);
    const { label: salary, minUsd } = formatSalaryRange(
      item.minSalary,
      item.maxSalary,
      typeof item.currency === "string" ? item.currency : "USD",
      typeof item.salaryPeriod === "string" ? item.salaryPeriod : "yearly"
    );
    const locs = Array.isArray(item.locationRestrictions) && item.locationRestrictions.length > 0
      ? item.locationRestrictions.slice(0, 2).join(", ")
      : "Remote Worldwide";
    const paragraphs = htmlToCleanParagraphs(item.description);
    const excerpt =
      stripToPlainLine(item.excerpt, 210) ||
      paragraphs[0]?.slice(0, 210) ||
      `${title} opportunity at ${company}.`;

    results.push({
      id: `himalayas-${String(item.guid ?? `${company}-${title}`).slice(-40)}`,
      title,
      company,
      companyLogo: sanitizeHttpUrl(item.companyLogo),
      location: locs,
      remote: true,
      jobType: normalizeJobType(item.employmentType),
      category: classifyJobCategory(title, skills, [...cats, ...parentCats]),
      salary,
      salaryMinUsd: minUsd,
      skills,
      excerpt,
      descriptionParagraphs: paragraphs.length > 0 ? paragraphs : [excerpt],
      applyUrl,
      source: "Himalayas",
      postedAt: new Date(postedEpoch).toISOString(),
      postedEpoch,
    });
  }
  return results;
}

async function fetchRemoteOkJobs(): Promise<LiveJob[]> {
  const payload = await fetchJsonWithTimeout("https://remoteok.com/api");
  const items = Array.isArray(payload) ? (payload as Record<string, unknown>[]) : [];
  const results: LiveJob[] = [];

  for (const item of items) {
    if (!item || typeof item !== "object" || !item.position) continue;
    if (results.length >= 45) break;

    const applyUrl = sanitizeHttpUrl(item.apply_url || item.url);
    const title = decodeHtmlEntities(String(item.position ?? "")).trim();
    const company = decodeHtmlEntities(String(item.company ?? "")).trim();
    if (!applyUrl || !title || !company) continue;

    const tags = Array.isArray(item.tags) ? item.tags.map(String) : [];
    const skills = normalizeSkills(tags, title);
    const postedEpoch = parseTimestampMs(item.date || item.epoch);
    const { label: salary, minUsd } = formatSalaryRange(item.salary_min, item.salary_max, "USD", "yearly");
    const paragraphs = htmlToCleanParagraphs(item.description);
    const excerpt = paragraphs[0]?.slice(0, 210) || `${title} at ${company}.`;

    results.push({
      id: `remoteok-${String(item.id ?? item.slug ?? `${company}-${title}`)}`,
      title,
      company,
      companyLogo: sanitizeHttpUrl(item.company_logo || item.logo),
      location: decodeHtmlEntities(String(item.location || "Remote Worldwide")).trim() || "Remote Worldwide",
      remote: true,
      jobType: "Full-Time",
      category: classifyJobCategory(title, skills, tags),
      salary,
      salaryMinUsd: minUsd,
      skills,
      excerpt,
      descriptionParagraphs: paragraphs.length > 0 ? paragraphs : [excerpt],
      applyUrl,
      source: "RemoteOK",
      postedAt: new Date(postedEpoch).toISOString(),
      postedEpoch,
    });
  }
  return results;
}

async function fetchArbeitnowJobs(): Promise<LiveJob[]> {
  const payload = (await fetchJsonWithTimeout("https://www.arbeitnow.com/api/job-board-api")) as {
    data?: Record<string, unknown>[];
  };
  const items = Array.isArray(payload?.data) ? payload.data.slice(0, 45) : [];
  const results: LiveJob[] = [];

  for (const item of items) {
    const applyUrl = sanitizeHttpUrl(item.url);
    const title = decodeHtmlEntities(String(item.title ?? "")).trim();
    const company = decodeHtmlEntities(String(item.company_name ?? "")).trim();
    if (!applyUrl || !title || !company) continue;

    const tags = Array.isArray(item.tags) ? item.tags.map(String) : [];
    const skills = normalizeSkills(tags, title);
    const postedEpoch = parseTimestampMs(item.created_at);
    const isRemote = Boolean(item.remote);
    const paragraphs = htmlToCleanParagraphs(item.description);
    const excerpt = paragraphs[0]?.slice(0, 210) || `${title} at ${company}.`;

    results.push({
      id: `arbeitnow-${String(item.slug ?? `${company}-${title}`).slice(0, 48)}`,
      title,
      company,
      companyLogo: null,
      location: decodeHtmlEntities(String(item.location || (isRemote ? "Remote" : "Europe"))).trim(),
      remote: isRemote,
      jobType: normalizeJobType(item.job_types),
      category: classifyJobCategory(title, skills, tags),
      salary: "Competitive",
      salaryMinUsd: null,
      skills,
      excerpt,
      descriptionParagraphs: paragraphs.length > 0 ? paragraphs : [excerpt],
      applyUrl,
      source: "Arbeitnow",
      postedAt: new Date(postedEpoch).toISOString(),
      postedEpoch,
    });
  }
  return results;
}

function deduplicateAndSortJobs(allJobs: LiveJob[]): LiveJob[] {
  const map = new Map<string, LiveJob>();
  const now = Date.now();

  for (const job of allJobs) {
    // Clamp malformed future timestamps to now so sort stays honest
    const safeEpoch = job.postedEpoch > now ? now : job.postedEpoch;
    const normalized: LiveJob = {
      ...job,
      postedEpoch: safeEpoch,
      postedAt: new Date(safeEpoch).toISOString(),
    };

    const dedupeKey = `${normalized.title.toLowerCase().replace(/[^a-z0-9]/g, "")}::${normalized.company
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")}`;

    const existing = map.get(dedupeKey);
    if (!existing) {
      map.set(dedupeKey, normalized);
      continue;
    }

    const existingScore = (existing.salaryMinUsd ? 2 : 0) + (existing.companyLogo ? 1 : 0);
    const nextScore = (normalized.salaryMinUsd ? 2 : 0) + (normalized.companyLogo ? 1 : 0);
    if (nextScore > existingScore || (nextScore === existingScore && normalized.postedEpoch > existing.postedEpoch)) {
      map.set(dedupeKey, normalized);
    }
  }

  return Array.from(map.values()).sort((a, b) => b.postedEpoch - a.postedEpoch);
}

async function refreshLiveFeed(): Promise<FeedCacheEntry> {
  if (inflightRefresh) return inflightRefresh;

  inflightRefresh = (async () => {
    const providers: { source: JobSource; loader: () => Promise<LiveJob[]> }[] = [
      { source: "Jobicy", loader: fetchJobicyJobs },
      { source: "Remotive", loader: fetchRemotiveJobs },
      { source: "Himalayas", loader: fetchHimalayasJobs },
      { source: "RemoteOK", loader: fetchRemoteOkJobs },
      { source: "Arbeitnow", loader: fetchArbeitnowJobs },
    ];

    const settled = await Promise.allSettled(providers.map((p) => p.loader()));
    const combined: LiveJob[] = [];
    const sourcesOnline: JobSource[] = [];

    settled.forEach((result, idx) => {
      const source = providers[idx].source;
      if (result.status === "fulfilled" && result.value.length > 0) {
        sourcesOnline.push(source);
        combined.push(...result.value);
      } else if (result.status === "rejected") {
        console.warn(`[JobMarket] ${source} fetch failed:`, result.reason?.message || result.reason);
      }
    });

    if (combined.length === 0 && feedCache) {
      return feedCache;
    }

    const entry: FeedCacheEntry = {
      jobs: deduplicateAndSortJobs(combined),
      sourcesOnline,
      fetchedAt: Date.now(),
    };
    feedCache = entry;
    return entry;
  })();

  try {
    return await inflightRefresh;
  } finally {
    inflightRefresh = null;
  }
}

function computeTrendingSkills(jobs: LiveJob[]): TrendingSkillStat[] {
  const skillAliases: [string, RegExp][] = [
    ["AI & LLMs", /\b(ai|llm|genai|machine learning|pytorch|tensorflow|nlp|openai)\b/i],
    ["Python", /\bpython\b/i],
    ["React & Frontend", /\b(react|next\.?js|typescript|frontend|front-end)\b/i],
    ["Cloud & DevOps", /\b(aws|gcp|azure|cloud|kubernetes|docker|devops|sre|terraform)\b/i],
    ["Node.js & Backend", /\b(node\.?js|golang|rust|java\b|backend|microservices|graphql)\b/i],
    ["Data & SQL", /\b(sql|postgres|postgresql|data engineer|spark|snowflake|analytics)\b/i],
    ["Cybersecurity", /\b(security|cyber|infosec|appsec|soc)\b/i],
    ["Product & UX", /\b(product|figma|ux|ui\/ux|design)\b/i],
  ];

  const total = Math.max(jobs.length, 1);
  const counts: TrendingSkillStat[] = skillAliases.map(([name, regex]) => {
    let count = 0;
    for (const job of jobs) {
      const hay = `${job.title} ${job.skills.join(" ")} ${job.excerpt}`;
      if (regex.test(hay)) count += 1;
    }
    return {
      name,
      count,
      sharePct: Math.round((count / total) * 100),
    };
  });

  return counts
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);
}

export interface GetLiveJobsQuery {
  q?: string;
  category?: JobCategory;
  workMode?: WorkModeFilter;
  jobType?: string;
  salaryOnly?: boolean;
  sort?: JobSortOption;
  refresh?: boolean;
}

export async function getLiveJobs(params: GetLiveJobsQuery = {}): Promise<JobMarketResponse> {
  const now = Date.now();
  const isStale = !feedCache || now - feedCache.fetchedAt > CACHE_TTL_MS;
  const canForceRefresh = Boolean(params.refresh) && now - lastForcedRefreshAt >= REFRESH_COOLDOWN_MS;

  let cached = true;
  let entry: FeedCacheEntry;
  if (isStale || canForceRefresh) {
    if (canForceRefresh) lastForcedRefreshAt = now;
    entry = await refreshLiveFeed();
    cached = false;
  } else {
    entry = feedCache!;
  }

  const allJobs = entry.jobs;
  const qLower = (params.q || "").trim().toLowerCase();
  const category = params.category && params.category !== "All" ? params.category : null;
  const workMode = params.workMode || "all";
  const jobType = params.jobType && params.jobType !== "All" ? params.jobType : null;
  const salaryOnly = Boolean(params.salaryOnly);
  const sort = params.sort === "salary" ? "salary" : "newest";

  let filtered = allJobs.filter((job) => {
    if (category && job.category !== category) return false;
    if (workMode === "remote" && !job.remote) return false;
    if (workMode === "onsite" && job.remote) return false;
    if (jobType && job.jobType !== jobType) return false;
    if (salaryOnly && job.salaryMinUsd === null) return false;

    if (qLower) {
      const hay = `${job.title} ${job.company} ${job.location} ${job.category} ${job.skills.join(" ")} ${job.excerpt}`.toLowerCase();
      const terms = qLower.split(/\s+/).filter(Boolean);
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });

  if (sort === "salary") {
    filtered = [...filtered].sort((a, b) => {
      const sa = a.salaryMinUsd ?? -1;
      const sb = b.salaryMinUsd ?? -1;
      if (sb !== sa) return sb - sa;
      return b.postedEpoch - a.postedEpoch;
    });
  }

  const oneDayAgo = now - 24 * 60 * 60 * 1000;
  const remoteCount = allJobs.filter((j) => j.remote).length;
  const salaryDisclosedCount = allJobs.filter((j) => j.salaryMinUsd !== null).length;
  const postedLast24hCount = allJobs.filter((j) => j.postedEpoch >= oneDayAgo).length;
  const activeCompaniesCount = new Set(allJobs.map((j) => j.company.toLowerCase())).size;

  return {
    jobs: filtered.slice(0, 60),
    stats: {
      totalLiveJobs: allJobs.length,
      matchedCount: filtered.length,
      remoteSharePct: allJobs.length > 0 ? Math.round((remoteCount / allJobs.length) * 100) : 0,
      salaryDisclosedCount,
      postedLast24hCount,
      activeCompaniesCount,
      sourcesOnline: entry.sourcesOnline,
      lastUpdated: new Date(entry.fetchedAt).toISOString(),
      trendingSkills: computeTrendingSkills(allJobs),
    },
    cached,
  };
}
