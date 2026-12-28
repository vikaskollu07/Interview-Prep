import type {
  JobCategory,
  JobMarketResponse,
  JobPrepGuide,
  JobSortOption,
  WorkModeFilter,
} from "../../shared/jobMarketTypes";

async function postGemini<T>(endpoint: string, payload: Record<string, unknown>): Promise<T> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data as T;
}

export const generateInterviewQuestion = async (role: string, topic: string): Promise<string> => {
  const data = await postGemini<{ text: string }>("/api/gemini/interview-question", { role, topic });
  return data.text;
};

export const getInterviewFeedback = async (question: string, answer: string) => {
  const data = await postGemini<{ feedback: unknown }>("/api/gemini/interview-feedback", { question, answer });
  return data.feedback;
};

export interface InterviewChatMessageClient {
  role: "user" | "ai";
  text: string;
}

export interface InterviewTurnClient {
  interviewerMessage: string;
  questionTopic: string;
  hint?: string;
  isComplete: boolean;
}

export interface InterviewEvaluationClient {
  confidence: number;
  clarity: number;
  grammar: number;
  technical: number;
  overallSummary: string;
  strengths: string[];
  suggestions: string[];
}

export const requestInterviewTurn = async (params: {
  type: string;
  role: string;
  difficulty: "Junior" | "Mid-Level" | "Senior";
  history: InterviewChatMessageClient[];
  questionNumber: number;
  maxQuestions: number;
}): Promise<InterviewTurnClient> => {
  const data = await postGemini<{ turn: InterviewTurnClient }>("/api/gemini/interview-turn", params);
  return data.turn;
};

export const evaluateMockInterviewSession = async (params: {
  type: string;
  role: string;
  difficulty: "Junior" | "Mid-Level" | "Senior";
  transcript: InterviewChatMessageClient[];
}): Promise<InterviewEvaluationClient> => {
  const data = await postGemini<{ evaluation: InterviewEvaluationClient }>(
    "/api/gemini/interview-evaluate",
    params
  );
  return data.evaluation;
};

export interface SolveDoubtClientOptions {
  context?: string;
  topic?: string;
  codeSnippet?: string;
  history?: { role: "user" | "ai"; text: string }[];
  mode?: "fast" | "deep";
}

export const solveDoubt = async (
  doubt: string,
  contextOrOptions?: string | SolveDoubtClientOptions
): Promise<string> => {
  const payload =
    typeof contextOrOptions === "string"
      ? { doubt, context: contextOrOptions }
      : { doubt, ...(contextOrOptions || {}) };
  const data = await postGemini<{ text: string }>("/api/gemini/solve-doubt", payload);
  return data.text;
};

export const solveDoubtStream = async (
  doubt: string,
  options: SolveDoubtClientOptions,
  onChunk: (fullText: string) => void
): Promise<string> => {
  const response = await fetch("/api/gemini/solve-doubt/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ doubt, ...options }),
  });

  if (!response.ok || !response.body) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Request failed with status ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let accumulated = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const jsonText = trimmed.slice(5).trim();
      if (!jsonText) continue;

      const parsed = JSON.parse(jsonText) as {
        delta?: string;
        error?: string;
        done?: boolean;
      };
      if (parsed.error) {
        throw new Error(parsed.error);
      }
      if (parsed.delta) {
        accumulated += parsed.delta;
        onChunk(accumulated);
      }
    }
  }

  return accumulated;
};

export const reviewCode = async (code: string, problem: string): Promise<string> => {
  const data = await postGemini<{ text: string }>("/api/gemini/review-code", { code, problem });
  return data.text;
};

export const generateMarketingContent = async (params: {
  brandName: string;
  topic: string;
  format: string;
  tone: string;
  audience: string;
}): Promise<string> => {
  const data = await postGemini<{ text: string }>("/api/gemini/generate-content", params);
  return data.text;
};

export interface AnimeSceneClient {
  sceneNumber: string;
  timeRange: string;
  title: string;
  japaneseTag: string;
  mood: "cyberpunk_tokyo" | "sakura_sunset" | "shonen_lightning" | "mecha_orbit";
  cameraMotion: "zoom_in" | "pan_left" | "speed_lines" | "float_up";
  visualDirection: string;
  caption: string;
  onScreenSuper?: string;
  ctaText?: string;
}

export interface AnimeStoryboardClient {
  episodeTitle: string;
  animeStyle: string;
  brandName?: string;
  ctaLabel?: string;
  scenes: AnimeSceneClient[];
}

export interface AdHookClient {
  angle: string;
  headline: string;
  openingLine: string;
}

export interface PlatformAdVariantClient {
  platform: string;
  framework: string;
  headline: string;
  primaryText: string;
  cta: string;
}

export interface AdCampaignPackageClient {
  campaignTitle: string;
  tagline: string;
  strategicAngle: string;
  targetPersona: string;
  creativeDirection: {
    visualVibe: string;
    pacing: string;
    audioCue: string;
  };
  hooks: AdHookClient[];
  adVariants: PlatformAdVariantClient[];
  storyboard: AnimeStoryboardClient;
}

export const generateAnimeScript = async (params: {
  brandName: string;
  content: string;
  tone: string;
  animeTheme: string;
  ctaLabel?: string;
}): Promise<AnimeStoryboardClient> => {
  const data = await postGemini<{ storyboard: AnimeStoryboardClient }>(
    "/api/gemini/generate-anime-script",
    params
  );
  return data.storyboard;
};

export const generateAdCampaign = async (params: {
  brandName: string;
  industry: string;
  productOffer: string;
  keyBenefit: string;
  audience: string;
  framework: string;
  tone: string;
  cta: string;
  animeTheme: string;
}): Promise<AdCampaignPackageClient> => {
  const data = await postGemini<{ campaign: AdCampaignPackageClient }>(
    "/api/gemini/generate-ad-campaign",
    params
  );
  return data.campaign;
};

export interface ExecutionTestResultClient {
  index: number;
  isSample: boolean;
  input: string;
  expected: string;
  actual: string;
  stdout: string;
  passed: boolean;
  error?: string;
}

export interface CodeExecutionResultClient {
  status: "Accepted" | "Wrong Answer" | "Runtime Error" | "Compile Error" | "Time Limit Exceeded";
  language: "python" | "javascript" | "typescript" | "java";
  mode: "run" | "submit";
  passedCount: number;
  totalCount: number;
  runtimeMs: number;
  compileError?: string;
  judgeMode: "native" | "ai-sandbox";
  results: ExecutionTestResultClient[];
}

export const executeCodeSubmission = async (params: {
  problemId: string;
  language: "python" | "javascript" | "typescript" | "java";
  code: string;
  mode: "run" | "submit";
}): Promise<CodeExecutionResultClient> => {
  return postGemini<CodeExecutionResultClient>("/api/code/execute", params);
};

export const fetchLiveJobs = async (params: {
  q?: string;
  category?: JobCategory;
  workMode?: WorkModeFilter;
  jobType?: string;
  salaryOnly?: boolean;
  sort?: JobSortOption;
  refresh?: boolean;
}): Promise<JobMarketResponse> => {
  const qs = new URLSearchParams();
  if (params.q?.trim()) qs.set("q", params.q.trim());
  if (params.category && params.category !== "All") qs.set("category", params.category);
  if (params.workMode && params.workMode !== "all") qs.set("workMode", params.workMode);
  if (params.jobType && params.jobType !== "All") qs.set("jobType", params.jobType);
  if (params.salaryOnly) qs.set("salaryOnly", "1");
  if (params.sort && params.sort !== "newest") qs.set("sort", params.sort);
  if (params.refresh) qs.set("refresh", "1");

  const queryStr = qs.toString();
  const response = await fetch(`/api/jobs${queryStr ? `?${queryStr}` : ""}`);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Failed to load live jobs (${response.status})`);
  }
  return data as JobMarketResponse;
};

export const generateJobPrep = async (params: {
  title: string;
  company: string;
  skills: string[];
  excerpt: string;
}): Promise<JobPrepGuide> => {
  const data = await postGemini<{ prep: JobPrepGuide }>("/api/gemini/job-prep", params);
  return data.prep;
};

