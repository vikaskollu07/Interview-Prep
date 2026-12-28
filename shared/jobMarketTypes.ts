export type JobSource = "Jobicy" | "Remotive" | "Himalayas" | "RemoteOK" | "Arbeitnow";

export type JobCategory =
  | "All"
  | "Software Engineering"
  | "AI & Data"
  | "Frontend & UI"
  | "Backend & Cloud"
  | "Product & Design"
  | "Security & QA"
  | "Other";

export type WorkModeFilter = "all" | "remote" | "onsite";
export type JobSortOption = "newest" | "salary";

export interface LiveJob {
  id: string;
  title: string;
  company: string;
  companyLogo: string | null;
  location: string;
  remote: boolean;
  jobType: string;
  category: Exclude<JobCategory, "All">;
  salary: string;
  salaryMinUsd: number | null;
  skills: string[];
  excerpt: string;
  descriptionParagraphs: string[];
  applyUrl: string;
  source: JobSource;
  postedAt: string;
  postedEpoch: number;
}

export interface TrendingSkillStat {
  name: string;
  count: number;
  sharePct: number;
}

export interface JobMarketStats {
  totalLiveJobs: number;
  matchedCount: number;
  remoteSharePct: number;
  salaryDisclosedCount: number;
  postedLast24hCount: number;
  activeCompaniesCount: number;
  sourcesOnline: JobSource[];
  lastUpdated: string;
  trendingSkills: TrendingSkillStat[];
}

export interface JobMarketResponse {
  jobs: LiveJob[];
  stats: JobMarketStats;
  cached: boolean;
}

export interface JobPrepGuide {
  matchSummary: string;
  keySkillsToHighlight: string[];
  likelyInterviewQuestions: {
    question: string;
    focusArea: string;
    tip: string;
  }[];
  studyChecklist: string[];
}
