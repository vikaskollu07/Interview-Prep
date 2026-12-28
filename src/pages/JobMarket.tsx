import React, { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  TrendingUp,
  MapPin,
  DollarSign,
  Briefcase,
  ArrowUpRight,
  Search,
  Filter,
  BarChart3,
  Zap,
  Globe,
  Building2,
  CheckCircle2,
  X,
  RefreshCw,
  Bookmark,
  Clock,
  Sparkles,
  ExternalLink,
  Loader2,
  RotateCcw,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "../App";
import { fetchLiveJobs, generateJobPrep } from "../services/geminiService";
import type {
  JobCategory,
  JobMarketStats,
  JobPrepGuide,
  JobSortOption,
  LiveJob,
  WorkModeFilter,
} from "../../shared/jobMarketTypes";

const CATEGORIES: JobCategory[] = [
  "All",
  "Software Engineering",
  "AI & Data",
  "Frontend & UI",
  "Backend & Cloud",
  "Product & Design",
  "Security & QA",
];

const JOB_TYPES = ["All", "Full-Time", "Contract", "Part-Time", "Internship"];

const SKILL_CARD_THEMES = [
  { color: "text-emerald-400", bg: "bg-emerald-500/10" },
  { color: "text-blue-400", bg: "bg-blue-500/10" },
  { color: "text-amber-400", bg: "bg-amber-500/10" },
  { color: "text-purple-400", bg: "bg-purple-500/10" },
];

function isSafeExternalUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  return url.startsWith("https://") || url.startsWith("http://");
}

function formatRelativeTime(epochMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - epochMs) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "1d ago";
  if (days < 30) return `${days}d ago`;
  return new Date(epochMs).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

interface CompanyAvatarProps {
  company: string;
  logo: string | null;
  size?: "sm" | "lg";
}

const CompanyAvatar: React.FC<CompanyAvatarProps> = ({ company, logo, size = "sm" }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const boxClass = size === "lg" ? "w-16 h-16 rounded-2xl text-xl" : "w-12 h-12 rounded-xl text-base";
  const initials = company
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");

  if (logo && isSafeExternalUrl(logo) && !imgFailed) {
    return (
      <div className={`${boxClass} bg-white flex items-center justify-center p-2 border border-zinc-800 shrink-0 overflow-hidden`}>
        <img
          src={logo}
          alt={company}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain"
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  return (
    <div
      className={`${boxClass} bg-gradient-to-br from-emerald-500/20 to-blue-500/20 border border-zinc-700 flex items-center justify-center font-bold text-emerald-300 shrink-0`}
    >
      {initials || <Building2 className="w-5 h-5" />}
    </div>
  );
};

interface StoredJobPrefs {
  savedIds: string[];
  appliedIds: string[];
  savedJobsMap: Record<string, LiveJob>;
}

export const JobMarket: React.FC = () => {
  const { user } = useAuth();
  const storageKey = `prepai_job_market_${user?.uid || "guest"}`;

  const [jobs, setJobs] = useState<LiveJob[]>([]);
  const [stats, setStats] = useState<JobMarketStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Filters & view controls
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [category, setCategory] = useState<JobCategory>("All");
  const [workMode, setWorkMode] = useState<WorkModeFilter>("all");
  const [jobType, setJobType] = useState<string>("All");
  const [salaryOnly, setSalaryOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<JobSortOption>("newest");
  const [showFilters, setShowFilters] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<"live" | "saved" | "applied">("live");
  const [visibleLimit, setVisibleLimit] = useState<number>(15);

  // User saved & applied tracking
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [appliedIds, setAppliedIds] = useState<string[]>([]);
  const [savedJobsMap, setSavedJobsMap] = useState<Record<string, LiveJob>>({});

  // Detail modal & AI role prep
  const [selectedJob, setSelectedJob] = useState<LiveJob | null>(null);
  const [modalTab, setModalTab] = useState<"overview" | "prep">("overview");
  const [prepCache, setPrepCache] = useState<Record<string, JobPrepGuide>>({});
  const [prepLoading, setPrepLoading] = useState<boolean>(false);
  const [prepError, setPrepError] = useState<string | null>(null);

  // Feedback banner
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const showBanner = useCallback((msg: string) => {
    setBannerMessage(msg);
  }, []);

  useEffect(() => {
    if (!bannerMessage) return;
    const t = setTimeout(() => setBannerMessage(null), 3200);
    return () => clearTimeout(t);
  }, [bannerMessage]);

  // Load persisted saved/applied jobs per user
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredJobPrefs>;
        setSavedIds(Array.isArray(parsed.savedIds) ? parsed.savedIds : []);
        setAppliedIds(Array.isArray(parsed.appliedIds) ? parsed.appliedIds : []);
        setSavedJobsMap(parsed.savedJobsMap && typeof parsed.savedJobsMap === "object" ? parsed.savedJobsMap : {});
      }
    } catch {
      // Ignore corrupt storage
    }
  }, [storageKey]);

  const persistPrefs = useCallback(
    (nextSaved: string[], nextApplied: string[], nextMap: Record<string, LiveJob>) => {
      try {
        const trimmedMap: Record<string, LiveJob> = {};
        const keepSet = new Set([...nextSaved, ...nextApplied]);
        for (const id of keepSet) {
          if (nextMap[id]) trimmedMap[id] = nextMap[id];
        }
        const payload: StoredJobPrefs = {
          savedIds: nextSaved,
          appliedIds: nextApplied,
          savedJobsMap: trimmedMap,
        };
        localStorage.setItem(storageKey, JSON.stringify(payload));
      } catch {
        // Ignore storage quota errors
      }
    },
    [storageKey]
  );

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadJobs = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const data = await fetchLiveJobs({
          q: debouncedQuery,
          category,
          workMode,
          jobType,
          salaryOnly,
          sort: sortBy,
          refresh: forceRefresh,
        });
        setJobs(data.jobs);
        setStats(data.stats);
        setVisibleLimit(15);
        if (forceRefresh) {
          showBanner(`Synced ${data.stats.totalLiveJobs} live job openings.`);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load live job listings.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [debouncedQuery, category, workMode, jobType, salaryOnly, sortBy, showBanner]
  );

  useEffect(() => {
    loadJobs(false);
  }, [loadJobs]);

  const toggleSaveJob = (job: LiveJob, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const exists = savedIds.includes(job.id);
    const nextSaved = exists ? savedIds.filter((id) => id !== job.id) : [job.id, ...savedIds];
    const nextMap = { ...savedJobsMap, [job.id]: job };
    setSavedIds(nextSaved);
    setSavedJobsMap(nextMap);
    persistPrefs(nextSaved, appliedIds, nextMap);
    showBanner(exists ? `Removed "${job.title}" from Saved Jobs` : `Saved "${job.title}"`);
  };

  const markJobApplied = (job: LiveJob) => {
    if (appliedIds.includes(job.id)) return;
    const nextApplied = [job.id, ...appliedIds];
    const nextMap = { ...savedJobsMap, [job.id]: job };
    setAppliedIds(nextApplied);
    setSavedJobsMap(nextMap);
    persistPrefs(savedIds, nextApplied, nextMap);
    showBanner(`Tracked application for ${job.title} at ${job.company}`);
  };

  const openJobModal = (job: LiveJob, initialTab: "overview" | "prep" = "overview") => {
    setSelectedJob(job);
    setModalTab(initialTab);
    setPrepError(null);
  };

  const handleLoadRolePrep = async (job: LiveJob) => {
    setModalTab("prep");
    if (prepCache[job.id]) return;
    setPrepLoading(true);
    setPrepError(null);
    try {
      const guide = await generateJobPrep({
        title: job.title,
        company: job.company,
        skills: job.skills,
        excerpt: job.excerpt,
      });
      setPrepCache((prev) => ({ ...prev, [job.id]: guide }));
    } catch (err) {
      setPrepError(err instanceof Error ? err.message : "Could not generate interview prep right now.");
    } finally {
      setPrepLoading(false);
    }
  };

  const resetAllFilters = () => {
    setSearchInput("");
    setDebouncedQuery("");
    setCategory("All");
    setWorkMode("all");
    setJobType("All");
    setSalaryOnly(false);
    setSortBy("newest");
    setViewMode("live");
  };

  const displayedJobs = useMemo(() => {
    if (viewMode === "live") {
      return jobs;
    }
    const targetIds = viewMode === "saved" ? savedIds : appliedIds;
    const liveLookup = new Map(jobs.map((j) => [j.id, j]));
    const list: LiveJob[] = [];
    for (const id of targetIds) {
      const item = liveLookup.get(id) || savedJobsMap[id];
      if (item) list.push(item);
    }
    if (!debouncedQuery) return list;
    const q = debouncedQuery.toLowerCase();
    return list.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        j.skills.some((s) => s.toLowerCase().includes(q))
    );
  }, [viewMode, jobs, savedIds, appliedIds, savedJobsMap, debouncedQuery]);

  const visibleJobs = displayedJobs.slice(0, visibleLimit);
  const hasActiveFilters =
    Boolean(debouncedQuery) ||
    category !== "All" ||
    workMode !== "all" ||
    jobType !== "All" ||
    salaryOnly ||
    sortBy !== "newest";

  const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;

  return (
    <div className="p-8 space-y-8 ml-64 bg-zinc-950 min-h-screen relative">
      <AnimatePresence>
        {bannerMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, x: "-50%" }}
            animate={{ opacity: 1, y: 20, x: "-50%" }}
            exit={{ opacity: 0, y: -20, x: "-50%" }}
            className="fixed top-4 left-1/2 z-50 w-full max-w-md px-4"
          >
            <div className="bg-emerald-500 text-zinc-950 p-4 rounded-2xl shadow-2xl flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="bg-zinc-950/15 p-2 rounded-xl">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <p className="font-bold text-sm">{bannerMessage}</p>
              </div>
              <button
                onClick={() => setBannerMessage(null)}
                className="p-1 hover:bg-zinc-950/10 rounded-lg transition-all"
                aria-label="Dismiss notification"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        )}

        {selectedJob && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedJob(null)}
              className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              className="relative w-full max-w-2xl max-h-[88vh] flex flex-col bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden shadow-2xl"
            >
              {/* Modal Header */}
              <div className="p-6 md:p-8 border-b border-zinc-800 flex items-start justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <CompanyAvatar company={selectedJob.company} logo={selectedJob.companyLogo} size="lg" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="px-2.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-[11px] font-bold">
                        {selectedJob.source}
                      </span>
                      <span className="text-xs text-zinc-500 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Posted {formatRelativeTime(selectedJob.postedEpoch)}
                      </span>
                    </div>
                    <h3 className="text-xl md:text-2xl font-bold text-white leading-snug">{selectedJob.title}</h3>
                    <p className="text-emerald-400 font-bold text-sm mt-0.5">{selectedJob.company}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedJob(null)}
                  className="p-2 hover:bg-zinc-800 rounded-xl transition-all shrink-0"
                  aria-label="Close job details"
                >
                  <X className="w-6 h-6 text-zinc-400" />
                </button>
              </div>

              {/* Modal Tabs */}
              <div className="px-6 md:px-8 pt-3 border-b border-zinc-800 flex items-center gap-2 bg-zinc-950/40">
                <button
                  onClick={() => setModalTab("overview")}
                  className={`px-4 py-2.5 text-sm font-bold border-b-2 transition-all ${
                    modalTab === "overview"
                      ? "border-emerald-500 text-white"
                      : "border-transparent text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  Role Details
                </button>
                <button
                  onClick={() => handleLoadRolePrep(selectedJob)}
                  className={`px-4 py-2.5 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
                    modalTab === "prep"
                      ? "border-emerald-500 text-emerald-400"
                      : "border-transparent text-zinc-500 hover:text-emerald-300"
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  AI Interview Prep
                </button>
              </div>

              {/* Modal Scrollable Body */}
              <div className="p-6 md:p-8 overflow-y-auto space-y-6 flex-1">
                {modalTab === "overview" ? (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3.5 bg-zinc-950 border border-zinc-800 rounded-2xl">
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Compensation</p>
                        <p className="text-white font-bold text-sm">{selectedJob.salary}</p>
                      </div>
                      <div className="p-3.5 bg-zinc-950 border border-zinc-800 rounded-2xl">
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Location</p>
                        <p className="text-white font-bold text-sm truncate" title={selectedJob.location}>
                          {selectedJob.location}
                        </p>
                      </div>
                      <div className="p-3.5 bg-zinc-950 border border-zinc-800 rounded-2xl">
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Work Mode</p>
                        <p className="text-white font-bold text-sm">{selectedJob.remote ? "Remote" : "On-site / Hybrid"}</p>
                      </div>
                      <div className="p-3.5 bg-zinc-950 border border-zinc-800 rounded-2xl">
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Type</p>
                        <p className="text-white font-bold text-sm">{selectedJob.jobType}</p>
                      </div>
                    </div>

                    {selectedJob.skills.length > 0 && (
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Key Skills & Tags</h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedJob.skills.map((skill) => (
                            <span
                              key={skill}
                              className="px-3 py-1.5 bg-zinc-800 text-zinc-200 text-xs font-bold rounded-xl border border-zinc-700"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Job Description</h4>
                      <div className="space-y-3 text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                        {selectedJob.descriptionParagraphs.map((para, idx) => (
                          <p key={idx}>{para}</p>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-6">
                    {prepLoading ? (
                      <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
                        <p className="text-sm font-bold text-white">Analyzing {selectedJob.title} requirements...</p>
                        <p className="text-xs text-zinc-500">Generating likely interview questions and prep checklist</p>
                      </div>
                    ) : prepError ? (
                      <div className="p-5 bg-red-500/10 border border-red-500/20 rounded-2xl text-sm text-red-300 space-y-3">
                        <p>{prepError}</p>
                        <button
                          onClick={() => handleLoadRolePrep(selectedJob)}
                          className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold"
                        >
                          Try Again
                        </button>
                      </div>
                    ) : prepCache[selectedJob.id] ? (
                      <>
                        <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl space-y-1.5">
                          <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Role Focus</p>
                          <p className="text-sm text-zinc-200 leading-relaxed">
                            {prepCache[selectedJob.id].matchSummary}
                          </p>
                        </div>

                        <div className="space-y-2.5">
                          <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Skills to Emphasize</h4>
                          <div className="flex flex-wrap gap-2">
                            {prepCache[selectedJob.id].keySkillsToHighlight.map((s) => (
                              <span
                                key={s}
                                className="px-3 py-1 bg-zinc-800 border border-zinc-700 rounded-xl text-xs font-bold text-emerald-300"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-3">
                          <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                            Likely Interview Questions
                          </h4>
                          {prepCache[selectedJob.id].likelyInterviewQuestions.map((q, idx) => (
                            <div
                              key={idx}
                              className="p-4 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
                                  {q.focusArea}
                                </span>
                              </div>
                              <p className="text-sm font-bold text-white">{q.question}</p>
                              <p className="text-xs text-zinc-400 leading-relaxed">Tip: {q.tip}</p>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-2.5">
                          <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Prep Checklist</h4>
                          <div className="space-y-2">
                            {prepCache[selectedJob.id].studyChecklist.map((step, idx) => (
                              <div key={idx} className="flex items-start gap-2.5 text-sm text-zinc-300">
                                <ChevronRight className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                                <span>{step}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    ) : null}
                  </div>
                )}
              </div>

              {/* Modal Footer Actions */}
              <div className="p-5 md:px-8 border-t border-zinc-800 bg-zinc-950/60 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleSaveJob(selectedJob)}
                    className={`px-4 py-3 rounded-xl font-bold text-xs border transition-all flex items-center gap-2 ${
                      savedIds.includes(selectedJob.id)
                        ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                        : "bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                    }`}
                  >
                    <Bookmark className="w-4 h-4" />
                    {savedIds.includes(selectedJob.id) ? "Saved" : "Save"}
                  </button>
                  <button
                    onClick={() => markJobApplied(selectedJob)}
                    disabled={appliedIds.includes(selectedJob.id)}
                    className={`px-4 py-3 rounded-xl font-bold text-xs border transition-all flex items-center gap-2 ${
                      appliedIds.includes(selectedJob.id)
                        ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300 cursor-default"
                        : "bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {appliedIds.includes(selectedJob.id) ? "Applied" : "Mark Applied"}
                  </button>
                </div>

                {isSafeExternalUrl(selectedJob.applyUrl) && (
                  <a
                    href={selectedJob.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => markJobApplied(selectedJob)}
                    className="px-6 py-3 rounded-xl font-bold text-sm bg-emerald-500 text-zinc-950 hover:bg-emerald-400 transition-all shadow-lg flex items-center gap-2"
                  >
                    Apply on {selectedJob.source}
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Top Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold text-white tracking-tight">Live Job Market</h2>
            {stats && (
              <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold rounded-xl">
                {stats.totalLiveJobs} Live Roles
              </span>
            )}
          </div>
          <p className="text-zinc-400 mt-1 text-sm">
            Real-time openings aggregated directly from active tech job boards, updated{" "}
            {stats ? formatRelativeTime(Date.parse(stats.lastUpdated)) : "live"}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-emerald-400 transition-all" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") setDebouncedQuery(searchInput.trim());
              }}
              placeholder="Search role, company, or skill..."
              className="pl-10 pr-9 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-200 focus:outline-none focus:ring-1 focus:ring-emerald-500/60 w-64 sm:w-72 transition-all"
            />
            {searchInput && (
              <button
                onClick={() => {
                  setSearchInput("");
                  setDebouncedQuery("");
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`px-3.5 py-2.5 border rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${
              showFilters
                ? "bg-zinc-800 border-zinc-700 text-white"
                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
            }`}
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>

          <button
            onClick={() => loadJobs(true)}
            disabled={refreshing}
            className="px-4 py-2.5 bg-emerald-500 text-zinc-950 rounded-xl text-sm font-bold hover:bg-emerald-400 transition-all flex items-center gap-2 disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Syncing..." : "Refresh Live"}
          </button>
        </div>
      </div>

      {/* Expandable Filter Strip */}
      {showFilters && (
        <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setCategory(cat);
                  setViewMode("live");
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  category === cat && viewMode === "live"
                    ? "bg-emerald-500 text-zinc-950"
                    : "bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-800/70">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkModeFilter)}
                className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-bold text-zinc-200 focus:outline-none focus:border-emerald-500"
              >
                <option value="all">All Work Modes</option>
                <option value="remote">Remote Only</option>
                <option value="onsite">On-site / Hybrid</option>
              </select>

              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-bold text-zinc-200 focus:outline-none focus:border-emerald-500"
              >
                {JOB_TYPES.map((jt) => (
                  <option key={jt} value={jt}>
                    {jt === "All" ? "All Job Types" : jt}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as JobSortOption)}
                className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-bold text-zinc-200 focus:outline-none focus:border-emerald-500"
              >
                <option value="newest">Sort: Newest Posted</option>
                <option value="salary">Sort: Highest Salary</option>
              </select>

              <button
                onClick={() => setSalaryOnly((v) => !v)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                  salaryOnly
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                    : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white"
                }`}
              >
                <DollarSign className="w-3.5 h-3.5" />
                Salary Disclosed
              </button>
            </div>

            {hasActiveFilters && (
              <button
                onClick={resetAllFilters}
                className="text-xs font-bold text-zinc-400 hover:text-white flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Filters
              </button>
            )}
          </div>
        </div>
      )}

      {/* Live Trending Skills from Actual Listings */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {(stats?.trendingSkills || []).map((skill, i) => {
          const theme = SKILL_CARD_THEMES[i % SKILL_CARD_THEMES.length];
          const searchToken = skill.name.split("&")[0].trim();
          return (
            <motion.button
              key={skill.name}
              type="button"
              onClick={() => {
                setSearchInput(searchToken);
                setDebouncedQuery(searchToken);
                setViewMode("live");
              }}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="text-left p-6 bg-zinc-900/50 border border-zinc-800 rounded-3xl hover:border-emerald-500/40 transition-all group"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-2 rounded-xl ${theme.bg}`}>
                  <TrendingUp className={`w-5 h-5 ${theme.color}`} />
                </div>
                <span className={`text-xs font-bold ${theme.color}`}>
                  {skill.count} live roles ({skill.sharePct}%)
                </span>
              </div>
              <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-1">In-Demand Skill</p>
              <h3 className="text-lg font-bold text-white group-hover:text-emerald-400 transition-colors">
                {skill.name}
              </h3>
            </motion.button>
          );
        })}
      </div>

      {/* Main Content + Market Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-5">
          {/* Feed View Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 p-1 rounded-2xl">
              <button
                onClick={() => setViewMode("live")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  viewMode === "live" ? "bg-emerald-500 text-zinc-950" : "text-zinc-400 hover:text-white"
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                Live Feed ({jobs.length})
              </button>
              <button
                onClick={() => setViewMode("saved")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  viewMode === "saved" ? "bg-emerald-500 text-zinc-950" : "text-zinc-400 hover:text-white"
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                Saved ({savedIds.length})
              </button>
              <button
                onClick={() => setViewMode("applied")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  viewMode === "applied" ? "bg-emerald-500 text-zinc-950" : "text-zinc-400 hover:text-white"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Applied ({appliedIds.length})
              </button>
            </div>

            {stats && viewMode === "live" && (
              <p className="text-xs text-zinc-500 font-medium">
                Showing {visibleJobs.length} of {stats.matchedCount} matching jobs
              </p>
            )}
          </div>

          {error ? (
            <div className="p-8 bg-red-500/10 border border-red-500/20 rounded-3xl text-center space-y-4">
              <p className="text-red-300 font-bold">{error}</p>
              <button
                onClick={() => loadJobs(true)}
                className="px-5 py-2.5 bg-emerald-500 text-zinc-950 rounded-xl font-bold text-sm hover:bg-emerald-400 transition-all"
              >
                Retry Loading Jobs
              </button>
            </div>
          ) : loading ? (
            <div className="space-y-4">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-3xl animate-pulse space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-zinc-800 rounded-xl" />
                      <div className="space-y-2">
                        <div className="h-5 w-52 bg-zinc-800 rounded-lg" />
                        <div className="h-3.5 w-36 bg-zinc-800 rounded-lg" />
                      </div>
                    </div>
                    <div className="h-5 w-24 bg-zinc-800 rounded-lg" />
                  </div>
                  <div className="h-4 w-full bg-zinc-800/70 rounded-lg" />
                </div>
              ))}
            </div>
          ) : visibleJobs.length === 0 ? (
            <div className="p-12 bg-zinc-900/40 border border-zinc-800 rounded-3xl text-center space-y-4">
              <Briefcase className="w-10 h-10 text-zinc-600 mx-auto" />
              <div className="space-y-1">
                <h4 className="text-lg font-bold text-white">
                  {viewMode === "live"
                    ? "No matching live postings found"
                    : viewMode === "saved"
                    ? "No saved jobs yet"
                    : "No tracked applications yet"}
                </h4>
                <p className="text-sm text-zinc-500">
                  {viewMode === "live"
                    ? "Try clearing your search or broadening your category and work mode filters."
                    : "Bookmark roles you like or apply to start tracking your pipeline."}
                </p>
              </div>
              <button
                onClick={resetAllFilters}
                className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold transition-all"
              >
                {viewMode === "live" ? "Reset All Filters" : "Browse Live Jobs"}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleJobs.map((job) => {
                const isSaved = savedIds.includes(job.id);
                const isApplied = appliedIds.includes(job.id);
                const isNew = job.postedEpoch >= oneDayAgo;

                return (
                  <motion.div
                    key={job.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={() => openJobModal(job, "overview")}
                    className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-3xl hover:border-emerald-500/35 hover:bg-zinc-900 transition-all group cursor-pointer"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        <CompanyAvatar company={job.company} logo={job.companyLogo} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            {isNew && (
                              <span className="px-2 py-0.5 bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 rounded-md text-[10px] font-bold uppercase tracking-wider">
                                New
                              </span>
                            )}
                            <span className="text-[11px] text-zinc-500 font-medium flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatRelativeTime(job.postedEpoch)}
                            </span>
                            <span className="text-[11px] text-zinc-600">•</span>
                            <span className="text-[11px] text-zinc-400 font-medium">{job.source}</span>
                          </div>

                          <h4 className="text-lg font-bold text-white group-hover:text-emerald-400 transition-all">
                            {job.title}
                          </h4>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-sm text-zinc-400">
                            <span className="flex items-center gap-1.5 font-medium text-zinc-300">
                              <Building2 className="w-3.5 h-3.5 text-zinc-500" />
                              {job.company}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                              {job.location}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2">
                        <div>
                          <p className="text-base font-bold text-white">{job.salary}</p>
                          <p className="text-xs text-zinc-500 font-medium">
                            {job.jobType} • {job.remote ? "Remote" : "On-site"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => toggleSaveJob(job, e)}
                          className={`p-2 rounded-xl border transition-all ${
                            isSaved
                              ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                              : "bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-white"
                          }`}
                          aria-label={isSaved ? "Unsave job" : "Save job"}
                        >
                          <Bookmark className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-zinc-400 mt-4 line-clamp-2 leading-relaxed">{job.excerpt}</p>

                    <div className="flex flex-wrap items-center justify-between gap-4 mt-5 pt-4 border-t border-zinc-800/60">
                      <div className="flex flex-wrap items-center gap-2">
                        {job.skills.slice(0, 4).map((skill) => (
                          <button
                            key={skill}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSearchInput(skill);
                              setDebouncedQuery(skill);
                              setViewMode("live");
                            }}
                            className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-bold uppercase tracking-wider rounded-lg border border-zinc-700 transition-colors"
                          >
                            {skill}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openJobModal(job, "prep");
                            handleLoadRolePrep(job);
                          }}
                          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-all"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                          Prep
                        </button>

                        {isSafeExternalUrl(job.applyUrl) && (
                          <a
                            href={job.applyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              e.stopPropagation();
                              markJobApplied(job);
                            }}
                            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-xs transition-all ${
                              isApplied
                                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25"
                                : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                            }`}
                          >
                            {isApplied ? (
                              <>
                                Applied
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </>
                            ) : (
                              <>
                                Apply Now
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </>
                            )}
                          </a>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}

              {displayedJobs.length > visibleLimit && (
                <button
                  onClick={() => setVisibleLimit((prev) => prev + 15)}
                  className="w-full py-3.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-2xl text-sm font-bold text-zinc-200 transition-all"
                >
                  Load More Jobs ({displayedJobs.length - visibleLimit} remaining)
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar: Live Market Pulse & Application Tracker */}
        <div className="space-y-8">
          <div className="p-7 bg-zinc-900/50 border border-zinc-800 rounded-3xl space-y-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <BarChart3 className="w-6 h-6 text-blue-400" />
              Live Market Pulse
            </h3>

            <div className="space-y-5">
              {[
                {
                  label: "Remote Share",
                  value: stats ? `${stats.remoteSharePct}%` : "—",
                  icon: Globe,
                  color: "text-blue-400",
                },
                {
                  label: "Posted Last 24h",
                  value: stats ? `${stats.postedLast24hCount}` : "—",
                  icon: Clock,
                  color: "text-emerald-400",
                },
                {
                  label: "With Salary Listed",
                  value: stats ? `${stats.salaryDisclosedCount}` : "—",
                  icon: DollarSign,
                  color: "text-amber-400",
                },
                {
                  label: "Hiring Companies",
                  value: stats ? `${stats.activeCompaniesCount}` : "—",
                  icon: Building2,
                  color: "text-purple-400",
                },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 bg-zinc-800 rounded-lg ${item.color}`}>
                      <item.icon className="w-4 h-4" />
                    </div>
                    <span className="text-zinc-400 text-sm font-medium">{item.label}</span>
                  </div>
                  <span className="text-white font-bold">{item.value}</span>
                </div>
              ))}
            </div>

            {stats && stats.sourcesOnline.length > 0 && (
              <div className="pt-5 border-t border-zinc-800 space-y-2.5">
                <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Active Job Feeds</p>
                <div className="flex flex-wrap gap-2">
                  {stats.sourcesOnline.map((src) => (
                    <span
                      key={src}
                      className="px-2.5 py-1 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-medium text-zinc-300"
                    >
                      {src}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="p-7 bg-zinc-900/50 border border-zinc-800 rounded-3xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
                <Zap className="w-5 h-5 text-emerald-400" />
                Your Job Pipeline
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setViewMode("saved")}
                className="p-4 bg-zinc-950 border border-zinc-800 hover:border-amber-500/40 rounded-2xl text-left transition-all"
              >
                <p className="text-2xl font-bold text-white">{savedIds.length}</p>
                <p className="text-xs text-zinc-400 font-medium mt-0.5">Saved Roles</p>
              </button>
              <button
                onClick={() => setViewMode("applied")}
                className="p-4 bg-zinc-950 border border-zinc-800 hover:border-emerald-500/40 rounded-2xl text-left transition-all"
              >
                <p className="text-2xl font-bold text-emerald-400">{appliedIds.length}</p>
                <p className="text-xs text-zinc-400 font-medium mt-0.5">Applied</p>
              </button>
            </div>

            <p className="text-xs text-zinc-500 leading-relaxed">
              Click <span className="text-emerald-400 font-bold">Prep</span> on any live role to generate tailored interview questions and a preparation checklist before applying.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
