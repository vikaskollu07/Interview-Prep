import React, { useState, useEffect, useRef, Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, Environment, ContactShadows } from "@react-three/drei";
import { ThreeDCard } from "../components/ThreeDCard";
import {
  EcommerceDashboardPreview,
  EcommerceConfig,
} from "../components/EcommerceDashboardPreview";
import { AiSaasPreview, AiSaasConfig } from "../components/AiSaasPreview";
import { PortfolioPreview, PortfolioConfig } from "../components/PortfolioPreview";
import { BusinessSitePreview, BusinessConfig } from "../components/BusinessSitePreview";
import {
  ProjectFiles,
  buildEcommerceCode,
  buildAiSaasCode,
  buildPortfolioCode,
  buildBusinessSiteCode,
  getInitialProjectFiles,
  getSchemaBoilerplate,
} from "../utils/projectTemplates";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  Database,
  Server,
  Globe,
  CheckCircle2,
  Code2,
  Cpu,
  Zap,
  Layers,
  ExternalLink,
  X,
  ChevronRight,
  Play,
  Monitor,
  FileCode,
  Save,
  Terminal,
  Check,
  Copy,
  Trash2,
  FolderOpen,
  BookOpen,
} from "lucide-react";
import Editor from "@monaco-editor/react";
import confetti from "canvas-confetti";

import { PROJECT_TEMPLATES } from "../constants";

type Template = (typeof PROJECT_TEMPLATES)[number];
type EditorFileKey = keyof ProjectFiles;

interface SavedProject {
  projectId: string;
  title: string;
  currentStep: number;
  completedTasks: Record<string, boolean>;
  files: ProjectFiles;
  ecomConfig: EcommerceConfig;
  saasConfig: AiSaasConfig;
  portfolioConfig: PortfolioConfig;
  businessConfig: BusinessConfig;
  completed?: boolean;
  updatedAt: string;
}

const STORAGE_KEY = "prepai_saved_projects_v1";

const DEFAULT_ECOM_CONFIG: EcommerceConfig = {
  storeName: "NovaCart",
  category: "Electronics",
  currency: "$",
  accent: "emerald",
  dashboardStyle: "operations",
  widgets: {
    analytics: true,
    orders: true,
    inventory: true,
    topProducts: true,
  },
};

const DEFAULT_SAAS_CONFIG: AiSaasConfig = {
  brandName: "CopyPulse AI",
  defaultFormat: "Social Post",
  defaultTone: "Energetic",
  audience: "Tech founders & product builders",
  animeTheme: "Cyberpunk Neo-Tokyo",
};

const DEFAULT_PORTFOLIO_CONFIG: PortfolioConfig = {
  fullName: "Alex Rivera",
  role: "Full-Stack Software Engineer",
  bio: "Designing and shipping resilient, accessible web applications and AI-powered developer tools.",
  location: "San Francisco, CA",
  email: "alex@riveradev.io",
  accent: "blue",
  style: "bento",
  availability: "Open to Work",
};

const DEFAULT_BUSINESS_CONFIG: BusinessConfig = {
  businessName: "Aura Studio",
  businessType: "Digital Agency",
  tagline:
    "We provide world-class solutions tailored for your unique business needs. Let's build something great together.",
  ctaLabel: "Start Your Project",
  accent: "emerald",
  style: "saas",
};

const TEMPLATE_COLORS: Record<string, string> = {
  "e-commerce": "#10b981",
  "ai-saas": "#8b5cf6",
  portfolio: "#3b82f6",
  "business-site": "#f59e0b",
};

export const ProjectBuilder: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"templates" | "my-projects" | "guides">("templates");
  const [selectedProject, setSelectedProject] = useState<Template | null>(null);
  const [isBuilding, setIsBuilding] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(
    null
  );
  const toastTimerRef = useRef<number | null>(null);

  const [savedProjects, setSavedProjects] = useState<SavedProject[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [assistantMessage, setAssistantMessage] = useState(
    "I've analyzed your project requirements. For this step, focus on the data models. Would you like me to generate a boilerplate schema for you?"
  );
  const [viewMode, setViewMode] = useState<"guide" | "editor" | "preview">("guide");
  const [activeFile, setActiveFile] = useState<EditorFileKey>("App.tsx");
  const [files, setFiles] = useState<ProjectFiles>(() =>
    getInitialProjectFiles("e-commerce", DEFAULT_ECOM_CONFIG)
  );

  // Builder Config States for all 4 templates
  const [ecomConfig, setEcomConfig] = useState<EcommerceConfig>(DEFAULT_ECOM_CONFIG);
  const [saasConfig, setSaasConfig] = useState<AiSaasConfig>(DEFAULT_SAAS_CONFIG);
  const [portfolioConfig, setPortfolioConfig] = useState<PortfolioConfig>(DEFAULT_PORTFOLIO_CONFIG);
  const [businessConfig, setBusinessConfig] = useState<BusinessConfig>(DEFAULT_BUSINESS_CONFIG);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedProjects));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedProjects]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (message: string, type: "success" | "error" | "info" = "info") => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  };

  const getCustomProjectTitle = (
    project: Template,
    ec = ecomConfig,
    sc = saasConfig,
    pc = portfolioConfig,
    bc = businessConfig
  ) => {
    if (project.id === "e-commerce" && ec.storeName.trim()) {
      return `${ec.storeName.trim()} (${project.title})`;
    }
    if (project.id === "ai-saas" && sc.brandName.trim()) {
      return `${sc.brandName.trim()} (${project.title})`;
    }
    if (project.id === "portfolio" && pc.fullName.trim()) {
      return `${pc.fullName.trim()} (${project.title})`;
    }
    if (project.id === "business-site" && bc.businessName.trim()) {
      return `${bc.businessName.trim()} (${project.title})`;
    }
    return project.title;
  };

  const persistCurrentProject = (markCompleted = false) => {
    if (!selectedProject) return;
    const entry: SavedProject = {
      projectId: selectedProject.id,
      title: getCustomProjectTitle(selectedProject),
      currentStep,
      completedTasks,
      files,
      ecomConfig,
      saasConfig,
      portfolioConfig,
      businessConfig,
      completed: markCompleted,
      updatedAt: new Date().toISOString(),
    };

    setSavedProjects((prev) => {
      const idx = prev.findIndex((p) => p.projectId === selectedProject.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = entry;
        return next;
      }
      return [entry, ...prev];
    });
  };

  const startProjectEnvironment = (project: Template, saved?: SavedProject) => {
    setSelectedProject(project);
    if (saved) {
      const nextEcom: EcommerceConfig = {
        ...DEFAULT_ECOM_CONFIG,
        ...(saved.ecomConfig || {}),
        widgets: {
          ...DEFAULT_ECOM_CONFIG.widgets,
          ...(saved.ecomConfig?.widgets || {}),
        },
      };
      const nextSaas: AiSaasConfig = {
        ...DEFAULT_SAAS_CONFIG,
        ...(saved.saasConfig || {}),
      };
      const nextPortfolio: PortfolioConfig = {
        ...DEFAULT_PORTFOLIO_CONFIG,
        ...(saved.portfolioConfig || {}),
      };
      const nextBusiness: BusinessConfig = {
        ...DEFAULT_BUSINESS_CONFIG,
        ...(saved.businessConfig || {}),
      };
      setCurrentStep(Math.min(saved.currentStep, project.roadmap.length - 1));
      setCompletedTasks(saved.completedTasks || {});
      setEcomConfig(nextEcom);
      setSaasConfig(nextSaas);
      setPortfolioConfig(nextPortfolio);
      setBusinessConfig(nextBusiness);
      setFiles(
        saved.files ||
          getInitialProjectFiles(project.id, nextEcom, nextSaas, nextPortfolio, nextBusiness)
      );
    } else {
      const freshEcom = { ...DEFAULT_ECOM_CONFIG };
      const freshSaas = { ...DEFAULT_SAAS_CONFIG };
      const freshPortfolio = { ...DEFAULT_PORTFOLIO_CONFIG };
      const freshBusiness = { ...DEFAULT_BUSINESS_CONFIG };
      setCurrentStep(0);
      setCompletedTasks({});
      setEcomConfig(freshEcom);
      setSaasConfig(freshSaas);
      setPortfolioConfig(freshPortfolio);
      setBusinessConfig(freshBusiness);
      setFiles(
        getInitialProjectFiles(project.id, freshEcom, freshSaas, freshPortfolio, freshBusiness)
      );
    }
    setActiveFile("App.tsx");
    setViewMode("guide");
    const introByProject: Record<string, string> = {
      "e-commerce":
        "Welcome to the E-Commerce Dashboard Builder! Customize your store name, currency, and dashboard widgets below, or open the Preview tab to test your live dashboard.",
      "ai-saas":
        "Welcome to the AI Content Generator Studio! Configure your brand workspace, default copy format, and tone below, then test live Gemini copy generation in the Preview tab.",
      portfolio:
        "Welcome to the Developer Portfolio Builder! Set your name, engineering role, bio, and accent theme below, then customize and add showcase projects in the Preview tab.",
      "business-site":
        "Welcome to the Business Landing Page Builder! Enter your business name, industry, tagline, and theme below to generate your site and launch the interactive preview.",
    };
    setAssistantMessage(
      introByProject[project.id] ||
        `I've set up your ${project.title} workspace. Work through the tasks, customize the code in the Editor, and inspect it in the Preview tab.`
    );
    setIsBuilding(true);
  };

  const currentRoadmapStep = selectedProject?.roadmap[currentStep] as
    | { id: string; title: string; description: string; tasks?: string[] }
    | undefined;

  const stepTasks = currentRoadmapStep?.tasks || [
    "Initialize the project structure",
    "Configure environment variables",
    "Set up the base components",
    "Verify the connection to the database",
  ];

  const getTaskKey = (stepIdx: number, task: string) => `${stepIdx}::${task}`;

  const toggleTask = (task: string) => {
    const key = getTaskKey(currentStep, task);
    setCompletedTasks((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleBuildEcommerceDashboard = () => {
    if (!ecomConfig.storeName.trim()) {
      showToast("Please enter a store name for your dashboard!", "error");
      return;
    }
    const enabledCount = Object.values(ecomConfig.widgets).filter(Boolean).length;
    if (enabledCount === 0) {
      showToast("Select at least one dashboard widget to build.", "error");
      return;
    }

    const generatedApp = buildEcommerceCode(ecomConfig);
    setFiles((prev) => ({ ...prev, "App.tsx": generatedApp }));
    setAssistantMessage(
      `Built the "${ecomConfig.storeName.trim()}" E-Commerce Dashboard (${ecomConfig.category}, ${ecomConfig.currency}) with ${enabledCount} live modules. Opening interactive preview now!`
    );
    persistCurrentProject(false);
    setViewMode("preview");
    showToast(`${ecomConfig.storeName.trim()} dashboard built!`, "success");
  };

  const handleBuildAiSaas = () => {
    if (!saasConfig.brandName.trim()) {
      showToast("Please enter a workspace or brand name!", "error");
      return;
    }
    const generatedApp = buildAiSaasCode(saasConfig);
    setFiles((prev) => ({ ...prev, "App.tsx": generatedApp }));
    setAssistantMessage(
      `Configured "${saasConfig.brandName.trim()}" for ${saasConfig.defaultFormat} (${saasConfig.defaultTone} tone). Opening live AI Content Studio!`
    );
    persistCurrentProject(false);
    setViewMode("preview");
    showToast(`${saasConfig.brandName.trim()} studio ready!`, "success");
  };

  const handleBuildPortfolio = () => {
    if (!portfolioConfig.fullName.trim() || !portfolioConfig.role.trim()) {
      showToast("Please enter your name and engineering role!", "error");
      return;
    }
    const generatedApp = buildPortfolioCode(portfolioConfig);
    setFiles((prev) => ({ ...prev, "App.tsx": generatedApp }));
    setAssistantMessage(
      `Generated Developer Portfolio for ${portfolioConfig.fullName.trim()} (${portfolioConfig.role.trim()}). Opening live showcase preview!`
    );
    persistCurrentProject(false);
    setViewMode("preview");
    showToast(`${portfolioConfig.fullName.trim()}'s portfolio built!`, "success");
  };

  const handleGenerateBusinessContent = () => {
    const cleanName = businessConfig.businessName.trim();
    const cleanType = businessConfig.businessType.trim();
    if (!cleanName || !cleanType) {
      showToast("Please enter your business name and type first!", "error");
      return;
    }
    const generatedApp = buildBusinessSiteCode(businessConfig);
    setFiles((prev) => ({ ...prev, "App.tsx": generatedApp }));
    setAssistantMessage(
      `Generated a complete landing page for ${cleanName} (${cleanType}) including sticky navigation, interactive services, featured work, testimonials, quote request modal, and contact form.`
    );
    persistCurrentProject(false);
    setViewMode("preview");
    showToast(`Generated ${cleanName} landing page!`, "success");
  };

  const handleGenerateSchema = () => {
    if (!selectedProject) return;
    const schemaSql = getSchemaBoilerplate(selectedProject.id);
    setFiles((prev) => ({
      ...prev,
      "schema.sql": schemaSql,
    }));
    setAssistantMessage(
      `Generated the PostgreSQL schema boilerplate for ${selectedProject.title} and updated schema.sql in the Editor tab.`
    );
    showToast("Schema added to schema.sql!", "success");
  };

  const handleExplainBestPractices = () => {
    if (!selectedProject || !currentRoadmapStep) return;
    const byProject: Record<string, string> = {
      "e-commerce": `For "${currentRoadmapStep.title}": Store prices in exact decimal/cents precision, index order status & timestamps, and compute KPI aggregations cleanly before rendering charts.`,
      "ai-saas": `For "${currentRoadmapStep.title}": Route all Gemini API calls through server endpoints, keep prompts parameterized by tone and audience, and preserve generation history per user.`,
      portfolio: `For "${currentRoadmapStep.title}": Lead with measurable project impact metrics, support quick category filtering, and keep contact actions friction-free.`,
      "business-site": `For "${currentRoadmapStep.title}": Pair clear above-the-fold value propositions with social proof and single-click quote/contact flows.`,
    };
    setAssistantMessage(
      byProject[selectedProject.id] ||
        `For "${currentRoadmapStep.title}": Keep components modular, validate all inputs, and verify responsive layout.`
    );
    showToast("Best practices updated!", "info");
  };

  const isStepComplete = () => {
    return stepTasks.every((task: string) => completedTasks[getTaskKey(currentStep, task)] === true);
  };

  const handleNextStep = () => {
    if (!selectedProject) return;
    if (!isStepComplete()) {
      showToast(
        `Please complete all ${stepTasks.length} implementation steps before moving forward.`,
        "error"
      );
      return;
    }

    if (currentStep < selectedProject.roadmap.length - 1) {
      setCurrentStep((prev) => prev + 1);
      setViewMode("guide");
      persistCurrentProject(false);
      showToast("Step completed! Moving to next step.", "success");
    } else {
      persistCurrentProject(true);
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#10b981", "#3b82f6", "#f59e0b", "#ec4899"],
      });
      showToast(
        "Congratulations! You've completed all steps. Your project is saved and ready to showcase!",
        "success"
      );
      setViewMode("preview");
    }
  };

  const handleRunEditorCode = () => {
    const appCode = files["App.tsx"] || "";
    if (!appCode.trim()) {
      showToast("App.tsx cannot be empty before running.", "error");
      return;
    }
    const openBraces = (appCode.match(/{/g) || []).length;
    const closeBraces = (appCode.match(/}/g) || []).length;
    if (openBraces !== closeBraces) {
      showToast(
        `Syntax check: unmatched braces in App.tsx (${openBraces} '{' vs ${closeBraces} '}').`,
        "error"
      );
      return;
    }
    persistCurrentProject(false);
    setViewMode("preview");
    showToast("Code compiled and running in live preview!", "success");
  };

  const handleCopyActiveCode = () => {
    navigator.clipboard.writeText(files[activeFile] || files["App.tsx"]);
    showToast(`Copied ${activeFile} code to clipboard!`, "success");
  };

  const handleCloseWorkspace = () => {
    setIsBuilding(false);
    setSelectedProject(null);
  };

  if (isBuilding && selectedProject) {
    const overallProgress = ((currentStep + 1) / selectedProject.roadmap.length) * 100;
    const tasksDone = stepTasks.filter((t: string) => completedTasks[getTaskKey(currentStep, t)]).length;
    const stepProgress = (tasksDone / stepTasks.length) * 100;

    const previewSlug = (
      selectedProject.id === "e-commerce" && ecomConfig.storeName.trim()
        ? ecomConfig.storeName.trim()
        : selectedProject.id === "ai-saas" && saasConfig.brandName.trim()
        ? saasConfig.brandName.trim()
        : selectedProject.id === "portfolio" && portfolioConfig.fullName.trim()
        ? portfolioConfig.fullName.trim()
        : selectedProject.id === "business-site" && businessConfig.businessName.trim()
        ? businessConfig.businessName.trim()
        : selectedProject.title
    )
      .toLowerCase()
      .replace(/\s+/g, "-");

    return (
      <div className="p-8 space-y-8 ml-64 bg-zinc-950 min-h-screen relative overflow-hidden">
        {/* Ambient Background Glows */}
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-emerald-500/5 rounded-full blur-[120px] pointer-events-none animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none animate-pulse delay-1000" />

        <div className="flex flex-wrap items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <button
              onClick={handleCloseWorkspace}
              title="Back to Project Builder"
              className="p-2 bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-400 hover:text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-2xl font-bold text-white tracking-tight">{selectedProject.title}</h2>
              <div className="flex items-center gap-3 mt-1">
                <p className="text-zinc-500 text-xs font-medium">
                  Step {currentStep + 1} of {selectedProject.roadmap.length}
                </p>
                <div className="w-28 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                    style={{ width: `${overallProgress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-2xl p-1">
            {[
              { id: "guide", icon: Layers, label: "Guide" },
              { id: "editor", icon: FileCode, label: "Editor" },
              { id: "preview", icon: Monitor, label: "Preview" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setViewMode(tab.id as "guide" | "editor" | "preview")}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                  viewMode === tab.id
                    ? "bg-zinc-800 text-emerald-400 shadow-lg"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleCopyActiveCode}
              className="px-3.5 py-2 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-xl text-sm font-bold hover:bg-zinc-800 transition-all flex items-center gap-2"
            >
              <Copy className="w-4 h-4" />
              Copy Code
            </button>
            <button
              onClick={() => {
                persistCurrentProject(false);
                showToast("Progress saved to My Projects!", "success");
              }}
              className="px-4 py-2 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-xl text-sm font-bold hover:bg-zinc-800 transition-all flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Save
            </button>
            <button
              onClick={handleNextStep}
              className="px-6 py-2 bg-emerald-500 text-zinc-950 rounded-xl text-sm font-bold hover:bg-emerald-400 transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)]"
            >
              {currentStep === selectedProject.roadmap.length - 1 ? "Finish & Launch" : "Submit Step"}
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {viewMode === "guide" && (
            <motion.div
              key="guide"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10"
            >
              <div className="lg:col-span-2 space-y-6">
                <div className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-[32px] space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 font-bold">
                      {currentStep + 1}
                    </div>
                    <h3 className="text-xl font-bold text-white">
                      {selectedProject.roadmap[currentStep].title}
                    </h3>
                  </div>
                  <p className="text-zinc-400 leading-relaxed">
                    {selectedProject.roadmap[currentStep].description}
                  </p>

                  <div className="p-6 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-4 relative overflow-hidden group">
                    <div
                      className="absolute bottom-0 left-0 h-1 bg-emerald-500/30 transition-all duration-500"
                      style={{ width: `${stepProgress}%` }}
                    />
                    <h4 className="font-bold text-white flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Code2 className="w-5 h-5 text-blue-400" />
                        Implementation Guide
                      </div>
                      <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                        {tasksDone}/{stepTasks.length} Done
                      </span>
                    </h4>
                    <div className="space-y-3">
                      {stepTasks.map((task: string, i: number) => {
                        const checked = !!completedTasks[getTaskKey(currentStep, task)];
                        return (
                          <button
                            key={i}
                            onClick={() => toggleTask(task)}
                            className="w-full flex items-center gap-3 p-3 bg-zinc-900/50 rounded-xl border border-zinc-800/50 hover:bg-zinc-800 transition-all text-left"
                          >
                            <div
                              className={`w-5 h-5 rounded-md border ${
                                checked ? "border-emerald-500 bg-emerald-500/20" : "border-zinc-700"
                              } flex items-center justify-center transition-all`}
                            >
                              <div
                                className={`w-2 h-2 bg-emerald-500 rounded-sm transition-all ${
                                  checked ? "opacity-100 scale-100" : "opacity-0 scale-50"
                                }`}
                              />
                            </div>
                            <span className={`text-sm transition-all ${checked ? "text-emerald-400" : "text-zinc-400"}`}>
                              {task}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-[32px] flex items-center justify-between">
                  <button
                    disabled={currentStep === 0}
                    onClick={() => setCurrentStep((prev) => prev - 1)}
                    className="px-6 py-3 bg-zinc-800 text-zinc-400 rounded-xl font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-zinc-700 transition-all"
                  >
                    Previous Step
                  </button>
                  <div className="flex gap-2">
                    {selectedProject.roadmap.map((_, i) => (
                      <div
                        key={i}
                        className={`h-2 rounded-full transition-all ${
                          i === currentStep ? "w-6 bg-emerald-500" : "w-2 bg-zinc-800"
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    onClick={handleNextStep}
                    className="px-6 py-3 bg-emerald-500 text-zinc-950 rounded-xl font-bold text-sm hover:bg-emerald-400 transition-all"
                  >
                    {currentStep === selectedProject.roadmap.length - 1
                      ? "Finish Project"
                      : "Submit Step & Next"}
                  </button>
                </div>
              </div>

              <div className="space-y-6">
                <div className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-[32px] space-y-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
                  <h4 className="font-bold text-white flex items-center gap-2">
                    <Zap className="w-5 h-5 text-amber-400" />
                    AI Assistant
                  </h4>
                  <div className="space-y-4">
                    <motion.div
                      key={assistantMessage}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="p-4 bg-zinc-950 border border-zinc-800 rounded-2xl text-sm text-zinc-400 leading-relaxed italic relative whitespace-pre-line"
                    >
                      <div className="absolute -left-2 top-4 w-4 h-4 bg-zinc-950 border-l border-t border-zinc-800 rotate-45" />
                      "{assistantMessage}"
                    </motion.div>

                    <div className="flex flex-col gap-2">
                      {selectedProject.id === "e-commerce" && (
                        <div className="space-y-3 p-4 bg-zinc-950 border border-zinc-800 rounded-2xl">
                          <h5 className="text-xs font-bold text-white uppercase tracking-wider">
                            Dashboard Builder Config
                          </h5>
                          <input
                            type="text"
                            placeholder="Store Name (e.g. NovaCart)"
                            value={ecomConfig.storeName}
                            onChange={(e) =>
                              setEcomConfig((prev) => ({ ...prev, storeName: e.target.value }))
                            }
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 outline-none"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              placeholder="Category (e.g. Electronics)"
                              value={ecomConfig.category}
                              onChange={(e) =>
                                setEcomConfig((prev) => ({ ...prev, category: e.target.value }))
                              }
                              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 outline-none"
                            />
                            <select
                              value={ecomConfig.currency}
                              onChange={(e) =>
                                setEcomConfig((prev) => ({
                                  ...prev,
                                  currency: e.target.value as EcommerceConfig["currency"],
                                }))
                              }
                              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 outline-none"
                            >
                              <option value="$">USD ($)</option>
                              <option value="€">EUR (€)</option>
                              <option value="£">GBP (£)</option>
                              <option value="₹">INR (₹)</option>
                            </select>
                          </div>

                          <div>
                            <span className="block text-[11px] text-zinc-400 font-semibold mb-1">
                              Dashboard Style
                            </span>
                            <select
                              value={ecomConfig.dashboardStyle}
                              onChange={(e) =>
                                setEcomConfig((prev) => ({
                                  ...prev,
                                  dashboardStyle: e.target.value as EcommerceConfig["dashboardStyle"],
                                }))
                              }
                              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 outline-none"
                            >
                              <option value="operations">Operations Command (Live Feed)</option>
                              <option value="executive">Executive Growth (Margin & LTV:CAC)</option>
                              <option value="storefront">Storefront Pulse (Flash Sale & Funnel)</option>
                              <option value="omnichannel">Multi-Channel Matrix</option>
                            </select>
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[11px] text-zinc-400 font-semibold">Accent Color</span>
                            <div className="flex gap-2">
                              {(["emerald", "blue", "purple", "amber"] as const).map((color) => (
                                <button
                                  key={color}
                                  type="button"
                                  onClick={() =>
                                    setEcomConfig((prev) => ({ ...prev, accent: color }))
                                  }
                                  className={`w-5 h-5 rounded-full border-2 transition-transform ${
                                    ecomConfig.accent === color
                                      ? "border-white scale-110"
                                      : "border-transparent opacity-70"
                                  }`}
                                  style={{
                                    backgroundColor:
                                      color === "emerald"
                                        ? "#10b981"
                                        : color === "blue"
                                        ? "#3b82f6"
                                        : color === "purple"
                                        ? "#8b5cf6"
                                        : "#f59e0b",
                                  }}
                                />
                              ))}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 pt-1">
                            {[
                              { key: "analytics", label: "Analytics Charts" },
                              { key: "orders", label: "Order Tracking" },
                              { key: "inventory", label: "Inventory Monitor" },
                              { key: "topProducts", label: "Top Products" },
                            ].map((w) => {
                              const k = w.key as keyof EcommerceConfig["widgets"];
                              const enabled = ecomConfig.widgets[k];
                              return (
                                <button
                                  key={w.key}
                                  type="button"
                                  onClick={() =>
                                    setEcomConfig((prev) => ({
                                      ...prev,
                                      widgets: { ...prev.widgets, [k]: !prev.widgets[k] },
                                    }))
                                  }
                                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold border text-left transition-all flex items-center gap-1.5 ${
                                    enabled
                                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                                      : "bg-zinc-900 border-zinc-800 text-zinc-500"
                                  }`}
                                >
                                  <Check className={`w-3 h-3 ${enabled ? "opacity-100" : "opacity-20"}`} />
                                  {w.label}
                                </button>
                              );
                            })}
                          </div>

                          <button
                            onClick={handleBuildEcommerceDashboard}
                            className="w-full py-2.5 bg-emerald-500 text-zinc-950 rounded-xl text-xs font-bold hover:bg-emerald-400 transition-all flex items-center justify-center gap-1.5"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            Build & Preview Dashboard
                          </button>
                        </div>
                      )}

                      {selectedProject.id === "ai-saas" && (
                        <div className="space-y-3 p-4 bg-zinc-950 border border-zinc-800 rounded-2xl">
                          <h5 className="text-xs font-bold text-white uppercase tracking-wider">
                            AI Studio Config
                          </h5>
                          <input
                            type="text"
                            placeholder="Brand / Studio Name (e.g. CopyPulse AI)"
                            value={saasConfig.brandName}
                            onChange={(e) =>
                              setSaasConfig((prev) => ({ ...prev, brandName: e.target.value }))
                            }
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-purple-500 outline-none"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={saasConfig.defaultFormat}
                              onChange={(e) =>
                                setSaasConfig((prev) => ({
                                  ...prev,
                                  defaultFormat: e.target.value as AiSaasConfig["defaultFormat"],
                                }))
                              }
                              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-purple-500 outline-none"
                            >
                              <option value="Social Post">Social Post</option>
                              <option value="Launch Email">Launch Email</option>
                              <option value="Ad Copy">Ad Copy</option>
                              <option value="Blog Intro">Blog Intro</option>
                            </select>
                            <select
                              value={saasConfig.defaultTone}
                              onChange={(e) =>
                                setSaasConfig((prev) => ({
                                  ...prev,
                                  defaultTone: e.target.value as AiSaasConfig["defaultTone"],
                                }))
                              }
                              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-purple-500 outline-none"
                            >
                              <option value="Energetic">Energetic</option>
                              <option value="Professional">Professional</option>
                              <option value="Playful">Playful</option>
                              <option value="Minimal">Minimal</option>
                            </select>
                          </div>
                          <input
                            type="text"
                            placeholder="Target Audience"
                            value={saasConfig.audience}
                            onChange={(e) =>
                              setSaasConfig((prev) => ({ ...prev, audience: e.target.value }))
                            }
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-purple-500 outline-none"
                          />
                          <div>
                            <span className="block text-[11px] text-zinc-400 font-semibold mb-1">
                              1-Min Anime Video Style
                            </span>
                            <select
                              value={saasConfig.animeTheme || "Cyberpunk Neo-Tokyo"}
                              onChange={(e) =>
                                setSaasConfig((prev) => ({
                                  ...prev,
                                  animeTheme: e.target.value as AiSaasConfig["animeTheme"],
                                }))
                              }
                              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-purple-500 outline-none"
                            >
                              <option value="Cyberpunk Neo-Tokyo">Cyberpunk Neo-Tokyo</option>
                              <option value="Sakura Sunset">Sakura Sunset</option>
                              <option value="Shonen Lightning">Shonen Lightning</option>
                              <option value="Mecha Orbit">Mecha Orbit</option>
                            </select>
                          </div>
                          <button
                            onClick={handleBuildAiSaas}
                            className="w-full py-2.5 bg-purple-500 text-white rounded-xl text-xs font-bold hover:bg-purple-400 transition-all flex items-center justify-center gap-1.5"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            Build & Preview AI Studio
                          </button>
                        </div>
                      )}

                      {selectedProject.id === "portfolio" && (
                        <div className="space-y-3 p-4 bg-zinc-950 border border-zinc-800 rounded-2xl">
                          <h5 className="text-xs font-bold text-white uppercase tracking-wider">
                            Portfolio Builder Config
                          </h5>
                          <input
                            type="text"
                            placeholder="Your Full Name"
                            value={portfolioConfig.fullName}
                            onChange={(e) =>
                              setPortfolioConfig((prev) => ({ ...prev, fullName: e.target.value }))
                            }
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-blue-500 outline-none"
                          />
                          <input
                            type="text"
                            placeholder="Role (e.g. Full-Stack Engineer)"
                            value={portfolioConfig.role}
                            onChange={(e) =>
                              setPortfolioConfig((prev) => ({ ...prev, role: e.target.value }))
                            }
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-blue-500 outline-none"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              placeholder="Location"
                              value={portfolioConfig.location}
                              onChange={(e) =>
                                setPortfolioConfig((prev) => ({ ...prev, location: e.target.value }))
                              }
                              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-blue-500 outline-none"
                            />
                            <input
                              type="email"
                              placeholder="Email"
                              value={portfolioConfig.email}
                              onChange={(e) =>
                                setPortfolioConfig((prev) => ({ ...prev, email: e.target.value }))
                              }
                              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-blue-500 outline-none"
                            />
                          </div>
                          <textarea
                            rows={2}
                            placeholder="Short bio..."
                            value={portfolioConfig.bio}
                            onChange={(e) =>
                              setPortfolioConfig((prev) => ({ ...prev, bio: e.target.value }))
                            }
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-blue-500 outline-none resize-none"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={portfolioConfig.style || "bento"}
                              onChange={(e) =>
                                setPortfolioConfig((prev) => ({
                                  ...prev,
                                  style: e.target.value as PortfolioConfig["style"],
                                }))
                              }
                              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-blue-500 outline-none"
                            >
                              <option value="bento">Bento Studio</option>
                              <option value="terminal">Terminal Dev</option>
                              <option value="editorial">Editorial Minimal</option>
                            </select>
                            <select
                              value={portfolioConfig.availability || "Open to Work"}
                              onChange={(e) =>
                                setPortfolioConfig((prev) => ({
                                  ...prev,
                                  availability: e.target.value as PortfolioConfig["availability"],
                                }))
                              }
                              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-blue-500 outline-none"
                            >
                              <option value="Open to Work">Open to Work</option>
                              <option value="Freelance Available">Freelance Available</option>
                              <option value="Booked">Booked</option>
                            </select>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-zinc-400 font-semibold">Accent Color</span>
                            <div className="flex gap-2">
                              {(["blue", "emerald", "purple", "amber"] as const).map((color) => (
                                <button
                                  key={color}
                                  type="button"
                                  onClick={() =>
                                    setPortfolioConfig((prev) => ({ ...prev, accent: color }))
                                  }
                                  className={`w-5 h-5 rounded-full border-2 transition-transform ${
                                    portfolioConfig.accent === color
                                      ? "border-white scale-110"
                                      : "border-transparent opacity-70"
                                  }`}
                                  style={{
                                    backgroundColor:
                                      color === "emerald"
                                        ? "#10b981"
                                        : color === "blue"
                                        ? "#3b82f6"
                                        : color === "purple"
                                        ? "#8b5cf6"
                                        : "#f59e0b",
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                          <button
                            onClick={handleBuildPortfolio}
                            className="w-full py-2.5 bg-blue-500 text-white rounded-xl text-xs font-bold hover:bg-blue-400 transition-all flex items-center justify-center gap-1.5"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            Build & Preview Portfolio
                          </button>
                        </div>
                      )}

                      {selectedProject.id === "business-site" && (
                        <div className="space-y-3 p-4 bg-zinc-950 border border-zinc-800 rounded-2xl">
                          <h5 className="text-xs font-bold text-white uppercase tracking-wider">
                            Business Details
                          </h5>
                          <input
                            type="text"
                            placeholder="Business Name"
                            value={businessConfig.businessName}
                            onChange={(e) =>
                              setBusinessConfig((prev) => ({ ...prev, businessName: e.target.value }))
                            }
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 outline-none"
                          />
                          <input
                            type="text"
                            placeholder="Business Type (e.g. Digital Agency)"
                            value={businessConfig.businessType}
                            onChange={(e) =>
                              setBusinessConfig((prev) => ({ ...prev, businessType: e.target.value }))
                            }
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 outline-none"
                          />
                          <input
                            type="text"
                            placeholder="Primary CTA Label"
                            value={businessConfig.ctaLabel}
                            onChange={(e) =>
                              setBusinessConfig((prev) => ({ ...prev, ctaLabel: e.target.value }))
                            }
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 outline-none"
                          />
                          <textarea
                            rows={2}
                            placeholder="Hero tagline..."
                            value={businessConfig.tagline}
                            onChange={(e) =>
                              setBusinessConfig((prev) => ({ ...prev, tagline: e.target.value }))
                            }
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 outline-none resize-none"
                          />
                          <select
                            value={businessConfig.style || "saas"}
                            onChange={(e) =>
                              setBusinessConfig((prev) => ({
                                ...prev,
                                style: e.target.value as BusinessConfig["style"],
                              }))
                            }
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 outline-none"
                          >
                            <option value="saas">Modern SaaS Style</option>
                            <option value="agency">Creative Agency Dark</option>
                            <option value="local">Local & Retail Pro</option>
                          </select>
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-zinc-400 font-semibold">Accent Color</span>
                            <div className="flex gap-2">
                              {(["emerald", "blue", "purple", "amber"] as const).map((color) => (
                                <button
                                  key={color}
                                  type="button"
                                  onClick={() =>
                                    setBusinessConfig((prev) => ({ ...prev, accent: color }))
                                  }
                                  className={`w-5 h-5 rounded-full border-2 transition-transform ${
                                    businessConfig.accent === color
                                      ? "border-white scale-110"
                                      : "border-transparent opacity-70"
                                  }`}
                                  style={{
                                    backgroundColor:
                                      color === "emerald"
                                        ? "#10b981"
                                        : color === "blue"
                                        ? "#3b82f6"
                                        : color === "purple"
                                        ? "#8b5cf6"
                                        : "#f59e0b",
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                          <button
                            onClick={handleGenerateBusinessContent}
                            className="w-full py-2.5 bg-emerald-500 text-zinc-950 rounded-xl text-xs font-bold hover:bg-emerald-400 transition-all flex items-center justify-center gap-1.5"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            Generate & Preview Site
                          </button>
                        </div>
                      )}

                      <button
                        onClick={handleGenerateSchema}
                        className="w-full py-3 bg-zinc-800 border border-zinc-700 text-zinc-300 rounded-xl text-xs font-bold hover:bg-zinc-700 transition-all text-left px-4"
                      >
                        Generate Schema Boilerplate
                      </button>
                      <button
                        onClick={handleExplainBestPractices}
                        className="w-full py-3 bg-zinc-800 border border-zinc-700 text-zinc-300 rounded-xl text-xs font-bold hover:bg-zinc-700 transition-all text-left px-4"
                      >
                        Explain Best Practices
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-[32px] space-y-4">
                  <h4 className="font-bold text-white flex items-center gap-2">
                    <Layers className="w-5 h-5 text-blue-400" />
                    Resources
                  </h4>
                  <div className="space-y-2">
                    {selectedProject.techStack.map((tech) => (
                      <button
                        key={tech}
                        onClick={() => {
                          setAssistantMessage(
                            `${tech} Tip for ${selectedProject.title}: Follow official ${tech} patterns in your ${currentRoadmapStep?.title || "current"} step and inspect the starter files in the Editor tab.`
                          );
                          showToast(`Loaded ${tech} quick reference`, "info");
                        }}
                        className="w-full flex items-center justify-between p-3 bg-zinc-950 rounded-xl border border-zinc-800 hover:border-zinc-700 transition-all text-left"
                      >
                        <span className="text-xs text-zinc-300">{tech} Docs</span>
                        <ExternalLink className="w-3 h-3 text-zinc-500" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {viewMode === "editor" && (
            <motion.div
              key="editor"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="h-[calc(100vh-200px)] bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden flex flex-col relative z-10"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/50">
                <div className="flex items-center gap-2">
                  {(["App.tsx", "styles.css", "schema.sql"] as EditorFileKey[]).map((fileName) => (
                    <button
                      key={fileName}
                      onClick={() => setActiveFile(fileName)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all ${
                        activeFile === fileName
                          ? "bg-zinc-800 border-zinc-700 text-emerald-400"
                          : "border-transparent text-zinc-500 hover:text-zinc-300"
                      }`}
                    >
                      <FileCode className="w-4 h-4" />
                      <span className="text-xs font-bold">{fileName}</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-4">
                  <button
                    onClick={handleRunEditorCode}
                    className="flex items-center gap-2 px-4 py-1.5 bg-emerald-500 text-zinc-950 rounded-lg text-xs font-bold hover:bg-emerald-400 transition-all"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Run
                  </button>
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <Terminal className="w-4 h-4" />
                    <span>Terminal Ready</span>
                  </div>
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                </div>
              </div>
              <div className="flex-1">
                <Editor
                  height="100%"
                  language={
                    activeFile === "styles.css"
                      ? "css"
                      : activeFile === "schema.sql"
                      ? "sql"
                      : "typescript"
                  }
                  theme="vs-dark"
                  value={files[activeFile]}
                  onChange={(value) =>
                    setFiles((prev) => ({
                      ...prev,
                      [activeFile]: value || "",
                    }))
                  }
                  options={{
                    fontSize: 14,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    lineNumbers: "on",
                    roundedSelection: false,
                    padding: { top: 20 },
                  }}
                />
              </div>
            </motion.div>
          )}

          {viewMode === "preview" && (
            <motion.div
              key="preview"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="h-[calc(100vh-200px)] bg-zinc-950 border border-zinc-800 rounded-[32px] overflow-hidden shadow-2xl relative z-10"
            >
              <div className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-zinc-900/90 backdrop-blur-md rounded-full border border-zinc-800 text-[10px] font-bold text-white z-20 flex items-center gap-2">
                <Globe className="w-3 h-3 text-emerald-400" />
                https://{previewSlug}.preview.prepai.io
              </div>

              <div className="w-full h-full overflow-auto bg-zinc-950">
                {selectedProject.id === "e-commerce" ? (
                  <EcommerceDashboardPreview
                    config={ecomConfig}
                    onStyleChange={(dashboardStyle) =>
                      setEcomConfig((prev) => ({ ...prev, dashboardStyle }))
                    }
                    onNotify={showToast}
                  />
                ) : selectedProject.id === "ai-saas" ? (
                  <AiSaasPreview config={saasConfig} onNotify={showToast} />
                ) : selectedProject.id === "portfolio" ? (
                  <PortfolioPreview
                    config={portfolioConfig}
                    onConfigChange={(updates) =>
                      setPortfolioConfig((prev) => ({ ...prev, ...updates }))
                    }
                    onNotify={showToast}
                  />
                ) : (
                  <BusinessSitePreview
                    config={businessConfig}
                    onConfigChange={(updates) =>
                      setBusinessConfig((prev) => ({ ...prev, ...updates }))
                    }
                    onNotify={showToast}
                  />
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 50, x: "-50%" }}
              animate={{ opacity: 1, y: 0, x: "-50%" }}
              exit={{ opacity: 0, y: 20, x: "-50%" }}
              className={`fixed bottom-8 left-1/2 z-[100] px-6 py-3 rounded-2xl shadow-2xl border backdrop-blur-md flex items-center gap-3 ${
                toast.type === "success"
                  ? "bg-zinc-900/95 border-emerald-500/40 text-emerald-400"
                  : toast.type === "error"
                  ? "bg-zinc-900/95 border-red-500/40 text-red-400"
                  : "bg-zinc-900/95 border-blue-500/40 text-blue-400"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : toast.type === "error" ? (
                <X className="w-5 h-5" />
              ) : (
                <Zap className="w-5 h-5" />
              )}
              <span className="font-bold text-sm">{toast.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8 ml-64 bg-zinc-950 min-h-screen">
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 20, x: "-50%" }}
            className={`fixed bottom-8 left-1/2 z-[100] px-6 py-3 rounded-2xl shadow-2xl border backdrop-blur-md flex items-center gap-3 ${
              toast.type === "success"
                ? "bg-zinc-900/95 border-emerald-500/40 text-emerald-400"
                : toast.type === "error"
                ? "bg-zinc-900/95 border-red-500/40 text-red-400"
                : "bg-zinc-900/95 border-blue-500/40 text-blue-400"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : toast.type === "error" ? (
              <X className="w-5 h-5" />
            ) : (
              <Zap className="w-5 h-5" />
            )}
            <span className="font-bold text-sm">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Project Builder</h2>
          <p className="text-zinc-500 mt-1">
            Build real-world projects with step-by-step guidance and templates.
          </p>
        </div>
        <button
          onClick={() => startProjectEnvironment(PROJECT_TEMPLATES[0])}
          className="flex items-center gap-2 px-6 py-3 bg-emerald-500 text-zinc-950 rounded-2xl font-bold hover:bg-emerald-400 transition-all shadow-[0_0_30px_rgba(16,185,129,0.3)]"
        >
          <Plus className="w-5 h-5" />
          Build E-Commerce Dashboard
        </button>
      </div>

      <div className="flex items-center gap-2 border-b border-zinc-800">
        {(["templates", "my-projects", "guides"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-4 text-sm font-bold uppercase tracking-widest transition-all relative ${
              activeTab === tab ? "text-emerald-400" : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {tab.replace("-", " ")}
            {tab === "my-projects" && savedProjects.length > 0 && (
              <span className="ml-2 px-1.5 py-0.5 text-[10px] rounded-full bg-emerald-500/20 text-emerald-400">
                {savedProjects.length}
              </span>
            )}
            {activeTab === tab && (
              <motion.div
                layoutId="project-tab"
                className="absolute bottom-0 left-0 w-full h-0.5 bg-emerald-500"
              />
            )}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <AnimatePresence mode="wait">
          {activeTab === "templates" ? (
            <div className="col-span-3 space-y-6">
              <div className="h-[460px] bg-zinc-900/30 border border-zinc-800 rounded-[48px] overflow-hidden relative group">
                <div className="absolute inset-0 z-0">
                  <Canvas shadows dpr={[1, 2]}>
                    <PerspectiveCamera makeDefault position={[0, 0, 11.5]} fov={50} />
                    <OrbitControls
                      enableZoom={false}
                      enablePan={false}
                      maxPolarAngle={Math.PI / 2}
                      minPolarAngle={Math.PI / 2}
                    />
                    <ambientLight intensity={0.5} />
                    <pointLight position={[10, 10, 10]} intensity={1} castShadow />
                    <spotLight position={[-10, 10, 10]} angle={0.15} penumbra={1} intensity={1} castShadow />

                    <Suspense fallback={null}>
                      <group position={[0, 0, 0]}>
                        {PROJECT_TEMPLATES.map((template, i) => (
                          <ThreeDCard
                            key={template.id}
                            position={[(i - (PROJECT_TEMPLATES.length - 1) / 2) * 3.6, 0, 0]}
                            title={template.title}
                            color={TEMPLATE_COLORS[template.id] || "#3b82f6"}
                            onClick={() => setSelectedProject(template)}
                          />
                        ))}
                      </group>
                      <Environment preset="city" />
                      <ContactShadows position={[0, -2.5, 0]} opacity={0.4} scale={20} blur={2} far={4.5} />
                    </Suspense>
                  </Canvas>
                </div>
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 pointer-events-none text-center">
                  <div className="px-6 py-3 bg-zinc-950/80 backdrop-blur-xl border border-zinc-800 rounded-2xl text-zinc-400 text-sm font-bold flex items-center gap-3">
                    <Play className="w-4 h-4 text-emerald-400" />
                    Click a 3D card or choose a template below to start building
                  </div>
                </div>
              </div>

              {/* Accessible Template Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {PROJECT_TEMPLATES.map((template) => (
                  <div
                    key={template.id}
                    onClick={() => setSelectedProject(template)}
                    className="p-6 bg-zinc-900/60 border border-zinc-800 rounded-3xl hover:border-emerald-500/40 transition-all cursor-pointer flex flex-col justify-between space-y-4 group"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase tracking-wider rounded-lg border border-emerald-500/20">
                          {template.difficulty}
                        </span>
                        <span className="text-[10px] text-zinc-500 font-bold uppercase">
                          {template.roadmap.length} Steps
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white group-hover:text-emerald-400 transition-colors">
                        {template.title}
                      </h3>
                      <p className="text-xs text-zinc-400 leading-relaxed">{template.description}</p>
                    </div>
                    <div className="pt-2 flex items-center justify-between border-t border-zinc-800/80">
                      <div className="flex gap-1.5 flex-wrap">
                        {template.techStack.slice(0, 2).map((tech) => (
                          <span
                            key={tech}
                            className="px-2 py-0.5 bg-zinc-950 border border-zinc-800 rounded text-[10px] text-zinc-400"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                      <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                        Open <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : activeTab === "my-projects" ? (
            <div className="col-span-3">
              {savedProjects.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedProjects.map((saved) => {
                    const tpl = PROJECT_TEMPLATES.find((t) => t.id === saved.projectId);
                    if (!tpl) return null;
                    return (
                      <div
                        key={saved.projectId}
                        className="p-6 bg-zinc-900/60 border border-zinc-800 rounded-3xl space-y-4 flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span
                              className={`px-2.5 py-1 text-[10px] font-bold uppercase rounded-lg border ${
                                saved.completed
                                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                  : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                              }`}
                            >
                              {saved.completed
                                ? "Completed"
                                : `Step ${saved.currentStep + 1} of ${tpl.roadmap.length}`}
                            </span>
                            <button
                              onClick={() => {
                                setSavedProjects((prev) =>
                                  prev.filter((p) => p.projectId !== saved.projectId)
                                );
                                showToast("Removed saved project.", "info");
                              }}
                              className="p-1.5 text-zinc-500 hover:text-red-400 rounded-lg transition-colors"
                              title="Delete saved project"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <h4 className="text-lg font-bold text-white">{saved.title}</h4>
                          <p className="text-xs text-zinc-500">
                            Last saved {new Date(saved.updatedAt).toLocaleString()}
                          </p>
                        </div>
                        <button
                          onClick={() => startProjectEnvironment(tpl, saved)}
                          className="w-full py-2.5 bg-emerald-500 text-zinc-950 rounded-xl text-xs font-bold hover:bg-emerald-400 transition-all flex items-center justify-center gap-2"
                        >
                          <FolderOpen className="w-4 h-4" />
                          Resume Project
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-20 text-center space-y-4">
                  <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center mx-auto border border-zinc-800">
                    <Code2 className="w-8 h-8 text-zinc-700" />
                  </div>
                  <h4 className="text-xl font-bold text-white">No saved projects yet</h4>
                  <p className="text-zinc-500 max-w-sm mx-auto">
                    Start building any template and click Save to track your progress here.
                  </p>
                  <button
                    onClick={() => startProjectEnvironment(PROJECT_TEMPLATES[0])}
                    className="px-5 py-2.5 bg-emerald-500 text-zinc-950 rounded-xl text-xs font-bold hover:bg-emerald-400 transition-all"
                  >
                    Start E-Commerce Dashboard
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
              {PROJECT_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  className="p-6 bg-zinc-900/60 border border-zinc-800 rounded-3xl space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400">
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-lg font-bold text-white">{tpl.title} Guide</h4>
                        <p className="text-xs text-zinc-500">
                          {tpl.difficulty} • {tpl.roadmap.length} milestones
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => startProjectEnvironment(tpl)}
                      className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold transition-all"
                    >
                      Launch
                    </button>
                  </div>
                  <div className="space-y-2">
                    {tpl.roadmap.map((step, idx) => (
                      <div key={step.id} className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl">
                        <div className="text-xs font-bold text-zinc-200">
                          {idx + 1}. {step.title}
                        </div>
                        <div className="text-[11px] text-zinc-500 mt-0.5">{step.description}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Project Details Modal */}
      <AnimatePresence>
        {selectedProject && !isBuilding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setSelectedProject(null);
                setIsBuilding(false);
              }}
              className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-5xl bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 h-full overflow-hidden">
                <div className="h-64 md:h-full relative overflow-hidden">
                  <img
                    src={selectedProject.image}
                    alt={selectedProject.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-zinc-900/50 to-transparent" />
                  <button
                    onClick={() => {
                      setSelectedProject(null);
                      setIsBuilding(false);
                    }}
                    className="absolute top-6 left-6 p-2 bg-zinc-950/50 backdrop-blur-md rounded-full text-white hover:bg-zinc-950 transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex flex-col h-full overflow-hidden">
                  <div className="p-8 border-b border-zinc-800">
                    <div className="flex items-center gap-2 mb-4">
                      <span className="px-2 py-1 bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase tracking-wider rounded-lg border border-emerald-500/20">
                        {selectedProject.difficulty}
                      </span>
                      <span className="px-2 py-1 bg-zinc-800 text-zinc-500 text-[10px] font-bold uppercase tracking-wider rounded-lg border border-zinc-700">
                        {selectedProject.roadmap.length} Steps
                      </span>
                    </div>
                    <h3 className="text-3xl font-bold text-white mb-4">{selectedProject.title}</h3>
                    <p className="text-zinc-400 text-sm leading-relaxed">{selectedProject.description}</p>
                  </div>

                  <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
                    <div className="space-y-4">
                      <h4 className="text-lg font-bold text-white flex items-center gap-2">
                        <Layers className="w-5 h-5 text-emerald-400" />
                        Build Roadmap
                      </h4>

                      <div className="space-y-4">
                        {selectedProject.roadmap.map((step, idx) => (
                          <div
                            key={step.id}
                            className="group p-5 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-2 hover:border-emerald-500/30 transition-all"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-6 h-6 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-[10px] font-bold text-zinc-500 group-hover:text-emerald-400 transition-all">
                                  {idx + 1}
                                </div>
                                <h5 className="font-bold text-zinc-200 group-hover:text-white transition-all">
                                  {step.title}
                                </h5>
                              </div>
                              <ChevronRight className="w-4 h-4 text-zinc-700" />
                            </div>
                            <p className="text-xs text-zinc-500 leading-relaxed pl-9">
                              {step.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-6 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-4">
                      <h4 className="font-bold text-white flex items-center gap-2">
                        <Code2 className="w-5 h-5 text-blue-400" />
                        Tech Stack
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedProject.techStack.map((tech) => (
                          <span
                            key={tech}
                            className="px-3 py-1.5 bg-zinc-900 text-zinc-300 text-xs font-medium rounded-xl border border-zinc-800"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-8 bg-zinc-900/50 border-t border-zinc-800">
                    <button
                      onClick={() => startProjectEnvironment(selectedProject)}
                      className="w-full py-4 bg-emerald-500 text-zinc-950 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-emerald-400 transition-all shadow-[0_0_30px_rgba(16,185,129,0.3)]"
                    >
                      <Play className="w-5 h-5 fill-current" />
                      Start Project Environment
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-3xl space-y-8">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-white flex items-center gap-3">
            <Cpu className="w-6 h-6 text-blue-400" />
            Project Architecture Guide
          </h3>
          <button
            onClick={() => setActiveTab("guides")}
            className="text-sm font-bold text-blue-400 hover:text-blue-300 transition-all flex items-center gap-2"
          >
            View Documentation
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { label: "Frontend", icon: Globe, color: "text-blue-400", bg: "bg-blue-500/10" },
            { label: "Backend", icon: Server, color: "text-emerald-400", bg: "bg-emerald-500/10" },
            { label: "Database", icon: Database, color: "text-amber-400", bg: "bg-amber-500/10" },
            { label: "Deployment", icon: Zap, color: "text-purple-400", bg: "bg-purple-500/10" },
          ].map((layer) => (
            <div key={layer.label} className="p-6 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-4">
              <div className={`p-3 rounded-xl ${layer.bg} w-fit`}>
                <layer.icon className={`w-5 h-5 ${layer.color}`} />
              </div>
              <h4 className="text-lg font-bold text-white">{layer.label}</h4>
              <ul className="space-y-2">
                <li className="flex items-center gap-2 text-xs text-zinc-500">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                  Best Practices
                </li>
                <li className="flex items-center gap-2 text-xs text-zinc-500">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                  Security Patterns
                </li>
                <li className="flex items-center gap-2 text-xs text-zinc-500">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                  Scalability Tips
                </li>
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
