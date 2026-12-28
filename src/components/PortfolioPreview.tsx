import React, { useMemo, useState } from "react";
import {
  Github,
  ExternalLink,
  Mail,
  MapPin,
  Plus,
  Check,
  Copy,
  Code2,
  X,
  ArrowUpRight,
  Layers,
  Send,
  Terminal,
  Download,
  Trash2,
  Edit3,
  Sparkles,
  Activity,
  LayoutGrid,
  FileText,
  Inbox,
} from "lucide-react";

export type PortfolioStyle = "bento" | "terminal" | "editorial";
export type PortfolioAvailability = "Open to Work" | "Freelance Available" | "Booked";

export interface PortfolioConfig {
  fullName: string;
  role: string;
  bio: string;
  location: string;
  email: string;
  accent: "blue" | "emerald" | "purple" | "amber";
  style?: PortfolioStyle;
  availability?: PortfolioAvailability;
}

interface PortfolioProject {
  id: string;
  title: string;
  category: "Full-Stack" | "Frontend" | "AI";
  summary: string;
  highlights: string[];
  stack: string[];
  metrics: string;
  repoUrl: string;
}

interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  message: string;
  sentAt: string;
}

interface PortfolioPreviewProps {
  config: PortfolioConfig;
  onConfigChange?: (updates: Partial<PortfolioConfig>) => void;
  onNotify?: (message: string, type?: "success" | "error" | "info") => void;
}

const INITIAL_PROJECTS: PortfolioProject[] = [
  {
    id: "proj-1",
    title: "CloudSync Engine",
    category: "Full-Stack",
    summary: "Real-time distributed state sync engine supporting offline-first conflict resolution.",
    highlights: [
      "Built WebSocket delta compression reducing payload size by 68%",
      "Designed PostgreSQL + Redis pub/sub fanout architecture",
      "Handled 10k concurrent collaborative sessions in load tests",
    ],
    stack: ["TypeScript", "Node.js", "PostgreSQL", "Redis"],
    metrics: "68% lower latency",
    repoUrl: "https://github.com",
  },
  {
    id: "proj-2",
    title: "VisionFlow 3D Studio",
    category: "Frontend",
    summary: "Interactive WebGL product configurator with custom lighting and camera presets.",
    highlights: [
      "Implemented smooth OrbitControls and PBR materials in Three.js",
      "Achieved consistent 60fps via instanced mesh batching",
      "Built accessible keyboard navigation for 3D scene layers",
    ],
    stack: ["React", "Three.js", "Tailwind CSS", "Framer Motion"],
    metrics: "60 FPS WebGL",
    repoUrl: "https://github.com",
  },
  {
    id: "proj-3",
    title: "PromptLab Evaluator",
    category: "AI",
    summary: "Automated LLM prompt regression and scoring suite for production AI teams.",
    highlights: [
      "Added structured JSON rubric evaluation pipelines",
      "Visualized latency vs accuracy trade-offs across model versions",
      "Reduced prompt regression bugs before deployment by 4x",
    ],
    stack: ["Next.js", "Gemini API", "TypeScript", "Recharts"],
    metrics: "4x faster QA",
    repoUrl: "https://github.com",
  },
];

const SKILLS: { name: string; group: "Frontend" | "Backend" | "AI & Data"; level: number }[] = [
  { name: "TypeScript", group: "Frontend", level: 96 },
  { name: "React / Next.js", group: "Frontend", level: 95 },
  { name: "Three.js / WebGL", group: "Frontend", level: 88 },
  { name: "Tailwind CSS", group: "Frontend", level: 94 },
  { name: "Node.js / Express", group: "Backend", level: 92 },
  { name: "PostgreSQL", group: "Backend", level: 89 },
  { name: "Redis / WebSockets", group: "Backend", level: 86 },
  { name: "Gemini API / Agents", group: "AI & Data", level: 93 },
  { name: "Python / PyTorch", group: "AI & Data", level: 82 },
];

const CONTRIBUTION_GRID = [
  [1, 3, 2, 0, 4, 2, 1],
  [2, 4, 3, 1, 2, 3, 0],
  [0, 2, 4, 4, 3, 1, 2],
  [3, 1, 2, 3, 4, 4, 1],
  [2, 3, 1, 0, 2, 3, 2],
  [4, 4, 2, 3, 1, 2, 0],
  [1, 2, 3, 4, 4, 3, 2],
  [2, 0, 1, 3, 2, 4, 3],
  [3, 4, 4, 2, 1, 2, 1],
  [1, 3, 2, 4, 3, 0, 2],
  [4, 2, 3, 1, 4, 3, 2],
  [2, 4, 4, 3, 2, 4, 1],
  [3, 1, 2, 4, 4, 2, 3],
  [4, 3, 4, 2, 3, 4, 2],
];

const ACCENT_CLASSES: Record<
  PortfolioConfig["accent"],
  {
    pill: string;
    btn: string;
    btnHover: string;
    text: string;
    borderHover: string;
    heat: string[];
    bar: string;
  }
> = {
  blue: {
    pill: "bg-blue-500/10 border-blue-500/25 text-blue-400",
    btn: "bg-blue-500 text-white",
    btnHover: "hover:bg-blue-400",
    text: "text-blue-400",
    borderHover: "hover:border-blue-500/40",
    heat: ["bg-zinc-900", "bg-blue-950", "bg-blue-800", "bg-blue-600", "bg-blue-400"],
    bar: "bg-blue-500",
  },
  emerald: {
    pill: "bg-emerald-500/10 border-emerald-500/25 text-emerald-400",
    btn: "bg-emerald-500 text-zinc-950",
    btnHover: "hover:bg-emerald-400",
    text: "text-emerald-400",
    borderHover: "hover:border-emerald-500/40",
    heat: ["bg-zinc-900", "bg-emerald-950", "bg-emerald-800", "bg-emerald-600", "bg-emerald-400"],
    bar: "bg-emerald-500",
  },
  purple: {
    pill: "bg-purple-500/10 border-purple-500/25 text-purple-400",
    btn: "bg-purple-500 text-white",
    btnHover: "hover:bg-purple-400",
    text: "text-purple-400",
    borderHover: "hover:border-purple-500/40",
    heat: ["bg-zinc-900", "bg-purple-950", "bg-purple-800", "bg-purple-600", "bg-purple-400"],
    bar: "bg-purple-500",
  },
  amber: {
    pill: "bg-amber-500/10 border-amber-500/25 text-amber-400",
    btn: "bg-amber-500 text-zinc-950",
    btnHover: "hover:bg-amber-400",
    text: "text-amber-400",
    borderHover: "hover:border-amber-500/40",
    heat: ["bg-zinc-900", "bg-amber-950", "bg-amber-800", "bg-amber-600", "bg-amber-400"],
    bar: "bg-amber-500",
  },
};

export const PortfolioPreview: React.FC<PortfolioPreviewProps> = ({
  config,
  onConfigChange,
  onNotify,
}) => {
  const [localStyle, setLocalStyle] = useState<PortfolioStyle>(config.style || "bento");
  const [localAvailability, setLocalAvailability] = useState<PortfolioAvailability>(
    config.availability || "Open to Work"
  );
  const [filter, setFilter] = useState<string>("All");
  const [skillFilter, setSkillFilter] = useState<"All" | "Frontend" | "Backend" | "AI & Data">("All");
  const [projects, setProjects] = useState<PortfolioProject[]>(INITIAL_PROJECTS);
  const [selectedCaseStudy, setSelectedCaseStudy] = useState<PortfolioProject | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<PortfolioProject["category"]>("Full-Stack");
  const [newMetrics, setNewMetrics] = useState("Featured Build");
  const [newSummary, setNewSummary] = useState("");
  const [newStack, setNewStack] = useState("React, TypeScript, Tailwind");
  const [emailCopied, setEmailCopied] = useState(false);

  // Contact & Live Inbox
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactMsg, setContactMsg] = useState("");
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [showInbox, setShowInbox] = useState(false);

  // Interactive Terminal CLI state
  const [cliInput, setCliInput] = useState("");
  const [cliLogs, setCliLogs] = useState<{ cmd?: string; out: string }[]>([
    { out: "Connected to interactive portfolio shell. Type 'help' for commands." },
  ]);

  const activeStyle = config.style || localStyle;
  const activeAvailability = config.availability || localAvailability;
  const accent = ACCENT_CLASSES[config.accent] || ACCENT_CLASSES.blue;
  const displayName = config.fullName.trim() || "Alex Rivera";
  const displayRole = config.role.trim() || "Full-Stack Software Engineer";
  const displayBio =
    config.bio.trim() ||
    "Designing and shipping resilient, accessible web applications and AI-powered developer tools.";
  const displayLocation = config.location.trim() || "San Francisco, CA";
  const displayEmail = config.email.trim() || "alex@riveradev.io";

  const handleStyleSwitch = (nextStyle: PortfolioStyle) => {
    setLocalStyle(nextStyle);
    onConfigChange?.({ style: nextStyle });
    const labelMap: Record<PortfolioStyle, string> = {
      bento: "Bento Studio",
      terminal: "Terminal Dev",
      editorial: "Editorial Minimal",
    };
    onNotify?.(`Switched portfolio layout to ${labelMap[nextStyle]}`, "info");
  };

  const handleAvailabilityCycle = () => {
    const order: PortfolioAvailability[] = ["Open to Work", "Freelance Available", "Booked"];
    const next = order[(order.indexOf(activeAvailability) + 1) % order.length];
    setLocalAvailability(next);
    onConfigChange?.({ availability: next });
    onNotify?.(`Status updated to "${next}"`, "success");
  };

  const visibleProjects = useMemo(() => {
    return projects.filter((p) => filter === "All" || p.category === filter);
  }, [projects, filter]);

  const visibleSkills = useMemo(() => {
    return SKILLS.filter((s) => skillFilter === "All" || s.group === skillFilter);
  }, [skillFilter]);

  const openEditForm = (proj: PortfolioProject, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(proj.id);
    setNewTitle(proj.title);
    setNewCategory(proj.category);
    setNewMetrics(proj.metrics);
    setNewSummary(proj.summary);
    setNewStack(proj.stack.join(", "));
    setShowAddForm(true);
  };

  const handleDeleteProject = (id: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (selectedCaseStudy?.id === id) setSelectedCaseStudy(null);
    onNotify?.(`Removed "${title}" from showcase.`, "info");
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSummary.trim()) {
      onNotify?.("Please enter a project title and summary.", "error");
      return;
    }
    const stackList = newStack
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingId) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === editingId
            ? {
                ...p,
                title: newTitle.trim(),
                category: newCategory,
                metrics: newMetrics.trim() || "Featured Build",
                summary: newSummary.trim(),
                stack: stackList.length > 0 ? stackList : ["TypeScript", "React"],
              }
            : p
        )
      );
      onNotify?.(`Updated "${newTitle.trim()}"!`, "success");
    } else {
      const created: PortfolioProject = {
        id: `proj-${Date.now()}`,
        title: newTitle.trim(),
        category: newCategory,
        summary: newSummary.trim(),
        highlights: [
          "Built modular production-ready architecture",
          "Optimized core user flows and responsive UI",
        ],
        stack: stackList.length > 0 ? stackList : ["TypeScript", "React"],
        metrics: newMetrics.trim() || "Featured Build",
        repoUrl: "https://github.com",
      };
      setProjects((prev) => [created, ...prev]);
      onNotify?.(`Added "${created.title}" to portfolio showcase!`, "success");
    }

    setEditingId(null);
    setNewTitle("");
    setNewSummary("");
    setNewMetrics("Featured Build");
    setShowAddForm(false);
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(displayEmail);
    setEmailCopied(true);
    onNotify?.("Email copied to clipboard!", "success");
    setTimeout(() => setEmailCopied(false), 2000);
  };

  const handleDownloadResume = () => {
    const md = [
      `# ${displayName}`,
      `**${displayRole}** · ${displayLocation} · ${displayEmail}`,
      `Status: ${activeAvailability}`,
      ``,
      `## Summary`,
      displayBio,
      ``,
      `## Core Skills`,
      SKILLS.map((s) => `- ${s.name} (${s.group} · ${s.level}%)`).join("\n"),
      ``,
      `## Featured Projects`,
      ...projects.map(
        (p) =>
          `### ${p.title} (${p.category} · ${p.metrics})\n${p.summary}\nTech: ${p.stack.join(", ")}\n`
      ),
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${displayName.toLowerCase().replace(/\s+/g, "-")}-resume.md`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify?.("Exported Markdown Resume!", "success");
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMsg.trim()) {
      onNotify?.("Please fill out your name, email, and message.", "error");
      return;
    }
    const entry: ContactInquiry = {
      id: `msg-${Date.now()}`,
      name: contactName.trim(),
      email: contactEmail.trim(),
      message: contactMsg.trim(),
      sentAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setInquiries((prev) => [entry, ...prev]);
    setContactName("");
    setContactEmail("");
    setContactMsg("");
    onNotify?.(`Message received in live inbox for ${displayName}!`, "success");
  };

  const handleCliCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = cliInput.trim();
    if (!raw) return;
    const cmd = raw.toLowerCase();
    let out = "";

    if (cmd === "help") {
      out = "Commands: help | whoami | status | skills | projects | contact | clear";
    } else if (cmd === "whoami") {
      out = `${displayName} — ${displayRole} (${displayLocation})\n${displayBio}`;
    } else if (cmd === "status") {
      out = `Availability: ${activeAvailability} | Email: ${displayEmail}`;
    } else if (cmd === "skills") {
      out = SKILLS.map((s) => `${s.name} [${s.level}%]`).join(" · ");
    } else if (cmd === "projects") {
      out = projects.map((p, idx) => `${idx + 1}. ${p.title} (${p.metrics})`).join("\n");
    } else if (cmd === "contact") {
      out = `Reach me directly at ${displayEmail} or use the live inquiry form below.`;
    } else if (cmd === "clear") {
      setCliLogs([]);
      setCliInput("");
      return;
    } else {
      out = `Command not found: '${raw}'. Type 'help' to see available commands.`;
    }

    setCliLogs((prev) => [...prev, { cmd: raw, out }]);
    setCliInput("");
  };

  const availabilityDot =
    activeAvailability === "Open to Work"
      ? "bg-emerald-400"
      : activeAvailability === "Freelance Available"
      ? "bg-amber-400"
      : "bg-rose-400";

  const containerFont =
    activeStyle === "terminal"
      ? "font-mono"
      : activeStyle === "editorial"
      ? "font-serif"
      : "font-sans";

  return (
    <div
      className={`min-h-full ${
        activeStyle === "editorial" ? "bg-stone-950" : "bg-zinc-950"
      } text-white p-6 pt-16 max-w-5xl mx-auto space-y-8 ${containerFont}`}
    >
      {/* Top Preview Switcher & Live Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-zinc-900/70 border border-zinc-800 rounded-2xl">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "bento", label: "Bento Studio", icon: LayoutGrid },
            { id: "terminal", label: "Terminal Dev", icon: Terminal },
            { id: "editorial", label: "Editorial Minimal", icon: FileText },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeStyle === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleStyleSwitch(item.id as PortfolioStyle)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                  active ? accent.btn : "text-zinc-400 hover:text-white hover:bg-zinc-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAvailabilityCycle}
            className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 hover:border-zinc-700 rounded-xl text-xs font-bold flex items-center gap-2"
            title="Click to toggle live availability"
          >
            <span className={`w-2 h-2 rounded-full ${availabilityDot} animate-pulse`} />
            {activeAvailability}
          </button>

          <button
            type="button"
            onClick={() => setShowInbox((p) => !p)}
            className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 hover:border-zinc-700 rounded-xl text-xs font-bold flex items-center gap-1.5 text-zinc-200"
          >
            <Inbox className="w-3.5 h-3.5" />
            Inbox ({inquiries.length})
          </button>

          <button
            type="button"
            onClick={handleDownloadResume}
            className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 hover:border-zinc-700 rounded-xl text-xs font-bold flex items-center gap-1.5 text-zinc-200"
          >
            <Download className="w-3.5 h-3.5" />
            Resume .MD
          </button>
        </div>
      </div>

      {/* Live Inquiries Drawer */}
      {showInbox && (
        <div className="p-5 bg-zinc-900/90 border border-zinc-800 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Inbox className={`w-4 h-4 ${accent.text}`} />
              Live Portfolio Inquiries ({inquiries.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowInbox(false)}
              className="text-xs text-zinc-400 hover:text-white"
            >
              Close
            </button>
          </div>
          {inquiries.length === 0 ? (
            <p className="text-xs text-zinc-500">
              No inquiries yet. Submit the contact form below to test real-time capture.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {inquiries.map((inq) => (
                <div key={inq.id} className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">{inq.name}</span>
                    <span className="text-[10px] text-zinc-500">{inq.sentAt}</span>
                  </div>
                  <div className={`text-[11px] ${accent.text}`}>{inq.email}</div>
                  <p className="text-xs text-zinc-300 pt-1">{inq.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Hero Section (Adapts to activeStyle) */}
      {activeStyle === "terminal" ? (
        <header className="bg-zinc-900/80 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="px-4 py-2.5 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-[11px] text-zinc-400 ml-2">
                {displayName.toLowerCase().replace(/\s+/g, "_")}@dev-shell:~
              </span>
            </div>
            <span className="text-[10px] text-zinc-500">{displayLocation}</span>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <div className={`text-xs ${accent.text}`}>$ cat profile.json</div>
              <h1 className="text-3xl md:text-4xl font-black tracking-tight mt-1">{displayName}</h1>
              <p className="text-sm text-zinc-300 mt-1">{displayRole}</p>
              <p className="text-xs text-zinc-400 mt-2 max-w-2xl leading-relaxed">{displayBio}</p>
            </div>

            {/* Interactive CLI */}
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-2 max-h-52 overflow-y-auto text-xs">
              {cliLogs.map((log, i) => (
                <div key={i} className="space-y-1">
                  {log.cmd && (
                    <div className={accent.text}>
                      <span className="text-zinc-500">&gt; </span>
                      {log.cmd}
                    </div>
                  )}
                  <div className="text-zinc-300 whitespace-pre-wrap">{log.out}</div>
                </div>
              ))}
              <form onSubmit={handleCliCommand} className="flex items-center gap-2 pt-1">
                <span className={accent.text}>&gt;</span>
                <input
                  type="text"
                  value={cliInput}
                  onChange={(e) => setCliInput(e.target.value)}
                  placeholder="Type 'help', 'whoami', 'skills', 'projects'..."
                  className="flex-1 bg-transparent outline-none text-white placeholder:text-zinc-600"
                />
              </form>
            </div>
          </div>
        </header>
      ) : activeStyle === "editorial" ? (
        <header className="border-b border-zinc-800 pb-10 pt-4 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-400">
            <span className={`uppercase tracking-[0.2em] font-bold ${accent.text}`}>
              {displayRole}
            </span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {displayLocation}
              </span>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="underline hover:text-white flex items-center gap-1"
              >
                {emailCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {displayEmail}
              </button>
            </div>
          </div>
          <h1 className="text-5xl md:text-6xl font-black tracking-tight leading-none">
            {displayName}
          </h1>
          <p className="text-zinc-300 text-lg leading-relaxed max-w-3xl">{displayBio}</p>
        </header>
      ) : (
        <header className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 p-7 bg-zinc-900/50 border border-zinc-800 rounded-3xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className={`w-14 h-14 rounded-2xl ${accent.btn} font-black text-xl flex items-center justify-center shadow-lg`}
                >
                  {displayName[0].toUpperCase()}
                </div>
                <div>
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${accent.pill}`}
                  >
                    {displayRole}
                  </span>
                  <h1 className="text-3xl md:text-4xl font-black tracking-tight mt-1.5">
                    {displayName}
                  </h1>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {displayLocation}
                </span>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="px-3.5 py-1.5 bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-xs font-bold text-zinc-200 flex items-center gap-1.5 transition-all"
                >
                  {emailCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {displayEmail}
                </button>
              </div>
            </div>

            <p className="text-zinc-300 text-sm md:text-base leading-relaxed">{displayBio}</p>

            <div className="grid grid-cols-3 gap-3 pt-1">
              {[
                { label: "Shipped Apps", val: `${projects.length + 11}+` },
                { label: "Prod Uptime", val: "99.98%" },
                { label: "OSS Commits", val: "1,420" },
              ].map((stat) => (
                <div key={stat.label} className="p-3 bg-zinc-950 border border-zinc-800 rounded-2xl">
                  <div className="text-lg font-black text-white">{stat.val}</div>
                  <div className="text-[10px] text-zinc-500 font-semibold uppercase">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Contribution Activity Bento Tile */}
          <div className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-3xl flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Activity className={`w-4 h-4 ${accent.text}`} />
                Build Activity
              </span>
              <span className="text-[10px] text-zinc-500 font-bold">Last 14 Weeks</span>
            </div>

            <div className="grid grid-cols-14 gap-1.5">
              {CONTRIBUTION_GRID.map((week, wIdx) => (
                <div key={wIdx} className="space-y-1.5">
                  {week.map((lvl, dIdx) => (
                    <div
                      key={dIdx}
                      title={`Week ${wIdx + 1}, Day ${dIdx + 1}: ${lvl * 3} commits`}
                      className={`w-full aspect-square rounded-[3px] border border-zinc-800/60 ${accent.heat[lvl]} transition-transform hover:scale-125`}
                    />
                  ))}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-[10px] text-zinc-500">
              <span>Less</span>
              <div className="flex items-center gap-1">
                {accent.heat.map((cls, i) => (
                  <span key={i} className={`w-2.5 h-2.5 rounded-sm ${cls} border border-zinc-800`} />
                ))}
              </div>
              <span>More</span>
            </div>
          </div>
        </header>
      )}

      {/* Interactive Skills Matrix */}
      <section className="p-6 bg-zinc-900/40 border border-zinc-800 rounded-3xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Sparkles className={`w-4 h-4 ${accent.text}`} />
            Engineering Stack & Proficiency
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(["All", "Frontend", "Backend", "AI & Data"] as const).map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setSkillFilter(grp)}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  skillFilter === grp
                    ? accent.btn
                    : "bg-zinc-950 text-zinc-400 border border-zinc-800 hover:text-white"
                }`}
              >
                {grp}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {visibleSkills.map((skill) => (
            <div key={skill.name} className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-zinc-200">{skill.name}</span>
                <span className={`font-bold ${accent.text}`}>{skill.level}%</span>
              </div>
              <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                <div
                  className={`h-full ${accent.bar} rounded-full transition-all duration-500`}
                  style={{ width: `${skill.level}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Projects Showcase */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {["All", "Full-Stack", "Frontend", "AI"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  filter === cat
                    ? `${accent.btn}`
                    : "bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setNewTitle("");
              setNewSummary("");
              setNewMetrics("Featured Build");
              setShowAddForm((prev) => !prev);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${accent.btn} ${accent.btnHover} transition-all`}
          >
            <Plus className="w-4 h-4" />
            Add Project
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleSaveProject}
            className="p-5 bg-zinc-900 border border-zinc-800 rounded-2xl space-y-3"
          >
            <div className="text-xs font-bold text-white">
              {editingId ? "Edit Project" : "Add New Showcase Project"}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Project Title"
                className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-blue-500"
              />
              <select
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as PortfolioProject["category"])
                }
                className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none"
              >
                <option value="Full-Stack">Full-Stack</option>
                <option value="Frontend">Frontend</option>
                <option value="AI">AI</option>
              </select>
              <input
                type="text"
                value={newMetrics}
                onChange={(e) => setNewMetrics(e.target.value)}
                placeholder="Impact metric (e.g. 99ms API)"
                className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-blue-500"
              />
              <input
                type="text"
                value={newStack}
                onChange={(e) => setNewStack(e.target.value)}
                placeholder="Tech stack (comma separated)"
                className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-blue-500"
              />
            </div>
            <textarea
              rows={2}
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="Short project impact summary..."
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-blue-500 resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setEditingId(null);
                }}
                className="px-4 py-2 bg-zinc-800 text-zinc-300 rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`px-4 py-2 rounded-xl text-xs font-bold ${accent.btn}`}
              >
                {editingId ? "Save Changes" : "Publish to Portfolio"}
              </button>
            </div>
          </form>
        )}

        <div
          className={`grid gap-5 ${
            activeStyle === "editorial" ? "grid-cols-1" : "grid-cols-1 md:grid-cols-3"
          }`}
        >
          {visibleProjects.map((item) => (
            <div
              key={item.id}
              onClick={() => setSelectedCaseStudy(item)}
              className={`p-6 bg-zinc-900/70 border border-zinc-800 rounded-2xl space-y-4 ${accent.borderHover} transition-all cursor-pointer flex flex-col justify-between group`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[10px] font-bold uppercase ${accent.text}`}>
                    {item.category}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-zinc-400 bg-zinc-950 px-2 py-0.5 rounded-full border border-zinc-800">
                      {item.metrics}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => openEditForm(item, e)}
                      className="p-1 rounded-md text-zinc-500 hover:text-white hover:bg-zinc-800"
                      title="Edit project"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteProject(item.id, item.title, e)}
                      className="p-1 rounded-md text-zinc-500 hover:text-rose-400 hover:bg-zinc-800"
                      title="Remove project"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-white group-hover:underline">{item.title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{item.summary}</p>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap gap-1.5">
                  {item.stack.map((tech) => (
                    <span
                      key={tech}
                      className="px-2 py-0.5 bg-zinc-950 border border-zinc-800 rounded text-[10px] text-zinc-400"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80 text-xs">
                  <span className={`font-bold flex items-center gap-1 ${accent.text}`}>
                    Case Study <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-zinc-500 flex items-center gap-1">
                    <Github className="w-3.5 h-3.5" /> Source
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Contact Section */}
      <section className="p-6 bg-zinc-900/60 border border-zinc-800 rounded-3xl grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div className="space-y-3">
          <div className={`inline-flex items-center gap-1.5 text-xs font-bold ${accent.text}`}>
            <Mail className="w-4 h-4" /> Let's Collaborate · {activeAvailability}
          </div>
          <h3 className="text-2xl font-black">
            {activeAvailability === "Booked"
              ? "Booking next quarter engineering sprints."
              : "Open for full-time & consulting roles."}
          </h3>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Have an ambitious product or engineering challenge? Drop a quick note and I will reply within 24 hours.
          </p>
        </div>

        <form onSubmit={handleContactSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Your Name"
              className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-blue-500"
            />
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="Email Address"
              className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-blue-500"
            />
          </div>
          <textarea
            rows={2}
            value={contactMsg}
            onChange={(e) => setContactMsg(e.target.value)}
            placeholder="Tell me about your team or project..."
            className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-blue-500 resize-none"
          />
          <button
            type="submit"
            className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 ${accent.btn} ${accent.btnHover} transition-all`}
          >
            <Send className="w-3.5 h-3.5" />
            Send Message to Live Inbox
          </button>
        </form>
      </section>

      {/* Case Study Modal */}
      {selectedCaseStudy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className={`text-[10px] font-bold uppercase ${accent.text}`}>
                  {selectedCaseStudy.category} • {selectedCaseStudy.metrics}
                </span>
                <h3 className="text-2xl font-black mt-1">{selectedCaseStudy.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCaseStudy(null)}
                className="p-2 bg-zinc-800 rounded-xl text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed">{selectedCaseStudy.summary}</p>
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" /> Engineering Highlights
              </h4>
              <ul className="space-y-2">
                {selectedCaseStudy.highlights.map((h, i) => (
                  <li key={i} className="text-xs text-zinc-300 flex items-start gap-2">
                    <Check className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${accent.text}`} />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-zinc-800">
              <div className="flex flex-wrap gap-1.5">
                {selectedCaseStudy.stack.map((t) => (
                  <span key={t} className="px-2.5 py-1 bg-zinc-950 border border-zinc-800 rounded-lg text-[10px]">
                    {t}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  onNotify?.(`Opened ${selectedCaseStudy.title} architecture overview`, "info");
                  setSelectedCaseStudy(null);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${accent.btn}`}
              >
                <Code2 className="w-3.5 h-3.5" />
                Done
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
