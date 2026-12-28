import React, { useState, useEffect, useMemo } from "react";
import Editor from "@monaco-editor/react";
import ReactMarkdown from "react-markdown";
import confetti from "canvas-confetti";
import {
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Lightbulb,
  Terminal,
  Code2,
  Zap,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ListChecks,
  Clock,
  Sparkles,
  Loader2,
  X,
  History,
  BookOpen,
  Send
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { CODING_PROBLEMS, type CodeLanguage } from "../../shared/codingProblems";
import {
  executeCodeSubmission,
  reviewCode,
  solveDoubt,
  type CodeExecutionResultClient
} from "../services/geminiService";
import { useAuth } from "../App";

interface SubmissionRecord {
  id: string;
  problemId: string;
  language: CodeLanguage;
  status: CodeExecutionResultClient["status"];
  passedCount: number;
  totalCount: number;
  runtimeMs: number;
  code: string;
  timestamp: string;
}

interface StoredPracticeState {
  drafts: Record<string, string>;
  solvedIds: string[];
  submissions: SubmissionRecord[];
}

const LANGUAGE_LABELS: Record<CodeLanguage, string> = {
  python: "Python 3",
  javascript: "JavaScript",
  typescript: "TypeScript",
  java: "Java"
};

const LANGUAGE_EXTENSIONS: Record<CodeLanguage, string> = {
  python: "py",
  javascript: "js",
  typescript: "ts",
  java: "java"
};

const DIFFICULTY_STYLES: Record<string, string> = {
  Easy: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  Medium: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  Hard: "bg-red-500/10 text-red-400 border-red-500/20"
};

export const CodingPractice: React.FC = () => {
  const { user } = useAuth();
  const storageKey = `prepai_coding_practice_${user?.uid || "guest"}`;

  const [problemIndex, setProblemIndex] = useState(0);
  const [language, setLanguage] = useState<CodeLanguage>("python");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<"description" | "solution" | "submissions">("description");
  const [showProblemList, setShowProblemList] = useState(false);
  const [revealedHints, setRevealedHints] = useState<number>(0);

  const [isRunning, setIsRunning] = useState(false);
  const [runningMode, setRunningMode] = useState<"run" | "submit" | null>(null);
  const [execResult, setExecResult] = useState<CodeExecutionResultClient | null>(null);
  const [execError, setExecError] = useState<string | null>(null);
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);

  const [consoleView, setConsoleView] = useState<"tests" | "ai">("tests");
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiTitle, setAiTitle] = useState("AI Code Review");

  const activeProblem = CODING_PROBLEMS[problemIndex] || CODING_PROBLEMS[0];
  const draftKey = `${activeProblem.id}:${language}`;

  // Hydrate user's drafts, solved problems, and submission history
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredPracticeState>;
        setDrafts(parsed.drafts && typeof parsed.drafts === "object" ? parsed.drafts : {});
        setSolvedIds(Array.isArray(parsed.solvedIds) ? parsed.solvedIds : []);
        setSubmissions(Array.isArray(parsed.submissions) ? parsed.submissions : []);
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      setHydrated(true);
    }
  }, [storageKey]);

  // Persist changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: StoredPracticeState = { drafts, solvedIds, submissions };
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore quota issues
    }
  }, [drafts, solvedIds, submissions, storageKey, hydrated]);

  const code = useMemo(() => {
    return drafts[draftKey] ?? activeProblem.starterCode[language];
  }, [drafts, draftKey, activeProblem, language]);

  const updateCode = (val: string) => {
    setDrafts((prev) => ({ ...prev, [draftKey]: val }));
  };

  const problemSubmissions = useMemo(
    () => submissions.filter((s) => s.problemId === activeProblem.id),
    [submissions, activeProblem.id]
  );

  const handleSelectProblem = (idx: number) => {
    setProblemIndex(idx);
    setShowProblemList(false);
    setExecResult(null);
    setExecError(null);
    setSelectedCaseIdx(0);
    setRevealedHints(0);
    setAiResponse(null);
    setConsoleView("tests");
  };

  const handleResetCode = () => {
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[draftKey];
      return next;
    });
    setExecResult(null);
    setExecError(null);
  };

  const executeCode = async (mode: "run" | "submit") => {
    if (isRunning) return;
    if (!code.trim()) {
      setExecError("Editor is empty. Write your solution or click Reset to restore starter code.");
      setConsoleView("tests");
      return;
    }

    setIsRunning(true);
    setRunningMode(mode);
    setExecError(null);
    setConsoleView("tests");

    try {
      const res = await executeCodeSubmission({
        problemId: activeProblem.id,
        language,
        code,
        mode
      });
      setExecResult(res);

      // Focus first failed test case if any, otherwise Case 1
      const firstFailIdx = res.results.findIndex((r) => !r.passed);
      setSelectedCaseIdx(firstFailIdx >= 0 ? firstFailIdx : 0);

      if (mode === "submit") {
        const record: SubmissionRecord = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          problemId: activeProblem.id,
          language,
          status: res.status,
          passedCount: res.passedCount,
          totalCount: res.totalCount,
          runtimeMs: res.runtimeMs,
          code,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        };
        setSubmissions((prev) => [record, ...prev].slice(0, 40));

        if (res.status === "Accepted") {
          setSolvedIds((prev) =>
            prev.includes(activeProblem.id) ? prev : [...prev, activeProblem.id]
          );
          confetti({
            particleCount: 70,
            spread: 65,
            origin: { y: 0.7 }
          });
        }
      }
    } catch (err) {
      setExecError(err instanceof Error ? err.message : "Failed to execute code.");
    } finally {
      setIsRunning(false);
      setRunningMode(null);
    }
  };

  const handleAskHelp = async () => {
    if (aiLoading) return;
    setAiLoading(true);
    setAiTitle("AI Hint & Guidance");
    setConsoleView("ai");
    setAiResponse(null);
    try {
      const answer = await solveDoubt(
        `Give me a helpful hint and debugging guidance for the coding problem "${activeProblem.title}" in ${LANGUAGE_LABELS[language]} without spoiling the full solution unless my code is nearly complete.`,
        {
          topic: activeProblem.category,
          codeSnippet: code,
          context: activeProblem.description,
          mode: "fast"
        }
      );
      setAiResponse(answer || "Try checking your base cases and loop bounds carefully.");
    } catch (err) {
      setAiResponse(
        `Could not reach AI mentor: ${err instanceof Error ? err.message : "Unknown error"}`
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleAiReview = async () => {
    if (aiLoading) return;
    setAiLoading(true);
    setAiTitle("AI Code Review & Optimization");
    setConsoleView("ai");
    setAiResponse(null);
    try {
      const review = await reviewCode(
        code,
        `${activeProblem.title} (${LANGUAGE_LABELS[language]}): ${activeProblem.description}`
      );
      setAiResponse(review || "No review comments generated.");
    } catch (err) {
      setAiResponse(
        `Could not complete AI review: ${err instanceof Error ? err.message : "Unknown error"}`
      );
    } finally {
      setAiLoading(false);
    }
  };

  const activeCase = execResult?.results[selectedCaseIdx] || execResult?.results[0] || null;

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] ml-64 bg-zinc-950 overflow-hidden">
      {/* Top Problem Bar */}
      <div className="h-12 bg-zinc-900/70 border-b border-zinc-800 px-4 flex items-center justify-between shrink-0 relative z-30">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowProblemList((prev) => !prev)}
            className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl text-xs font-bold text-white transition-all"
          >
            <ListChecks className="w-4 h-4 text-emerald-400" />
            <span>
              {activeProblem.number}. {activeProblem.title}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${
                showProblemList ? "rotate-180" : ""
              }`}
            />
          </button>

          <div className="flex items-center gap-1 ml-1">
            <button
              onClick={() =>
                handleSelectProblem(
                  (problemIndex - 1 + CODING_PROBLEMS.length) % CODING_PROBLEMS.length
                )
              }
              title="Previous Problem"
              className="p-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-400 hover:text-white hover:border-zinc-700 transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleSelectProblem((problemIndex + 1) % CODING_PROBLEMS.length)}
              title="Next Problem"
              className="p-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-400 hover:text-white hover:border-zinc-700 transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {solvedIds.includes(activeProblem.id) && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Solved
            </span>
          )}
          <span className="text-xs text-zinc-400 font-semibold px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-lg">
            {solvedIds.length} / {CODING_PROBLEMS.length} Solved
          </span>
        </div>

        {/* Problem Picker Dropdown */}
        <AnimatePresence>
          {showProblemList && (
            <>
              <div
                onClick={() => setShowProblemList(false)}
                className="fixed inset-0 z-20"
              />
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="absolute left-4 top-12 w-96 max-h-[70vh] overflow-y-auto bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl p-2 z-30 custom-scrollbar"
              >
                <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Coding Interview Problems
                </div>
                <div className="space-y-1">
                  {CODING_PROBLEMS.map((p, idx) => {
                    const isSolved = solvedIds.includes(p.id);
                    const isCurrent = idx === problemIndex;
                    return (
                      <button
                        key={p.id}
                        onClick={() => handleSelectProblem(idx)}
                        className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-left transition-all ${
                          isCurrent
                            ? "bg-emerald-500/15 border border-emerald-500/30 text-white"
                            : "hover:bg-zinc-800/80 text-zinc-300 border border-transparent"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isSolved ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <div className="w-4 h-4 rounded-full border border-zinc-700 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">
                              {p.number}. {p.title}
                            </p>
                            <p className="text-[10px] text-zinc-500">{p.category}</p>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border shrink-0 ${
                            DIFFICULTY_STYLES[p.difficulty]
                          }`}
                        >
                          {p.difficulty}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Problem / Solution / Submissions Panel */}
        <div className="w-5/12 max-w-xl border-r border-zinc-800 flex flex-col min-h-0">
          <div className="flex items-center gap-1 p-2 border-b border-zinc-800 bg-zinc-900/50 shrink-0">
            {(["description", "solution", "submissions"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                  activeTab === tab
                    ? "bg-zinc-800 text-white"
                    : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900"
                }`}
              >
                {tab === "description" && <BookOpen className="w-3.5 h-3.5" />}
                {tab === "solution" && <Lightbulb className="w-3.5 h-3.5" />}
                {tab === "submissions" && <History className="w-3.5 h-3.5" />}
                <span>{tab}</span>
                {tab === "submissions" && problemSubmissions.length > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 bg-zinc-700 text-zinc-200 rounded text-[10px]">
                    {problemSubmissions.length}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
            {activeTab === "description" && (
              <>
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-2xl font-bold text-white">
                      {activeProblem.number}. {activeProblem.title}
                    </h2>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded border ${
                        DIFFICULTY_STYLES[activeProblem.difficulty]
                      }`}
                    >
                      {activeProblem.difficulty}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-zinc-500">
                    <div className="flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Acceptance: {activeProblem.acceptanceRate}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>{activeProblem.category}</span>
                    </div>
                  </div>
                </div>

                <div className="prose prose-invert prose-sm max-w-none text-zinc-300 leading-relaxed">
                  <ReactMarkdown>{activeProblem.description}</ReactMarkdown>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-400" />
                    Examples
                  </h3>
                  {activeProblem.examples.map((ex, i) => (
                    <div
                      key={i}
                      className="p-4 bg-zinc-900 rounded-2xl border border-zinc-800 space-y-1.5"
                    >
                      <div className="flex gap-2">
                        <span className="text-zinc-500 font-mono text-xs shrink-0">Input:</span>
                        <code className="text-zinc-200 font-mono text-xs break-all">{ex.input}</code>
                      </div>
                      <div className="flex gap-2">
                        <span className="text-zinc-500 font-mono text-xs shrink-0">Output:</span>
                        <code className="text-emerald-400 font-mono text-xs break-all">
                          {ex.output}
                        </code>
                      </div>
                      {ex.explanation && (
                        <p className="text-xs text-zinc-400 pt-1">{ex.explanation}</p>
                      )}
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Constraints
                  </h3>
                  <ul className="space-y-1.5">
                    {activeProblem.constraints.map((c, idx) => (
                      <li
                        key={idx}
                        className="text-xs font-mono text-zinc-400 px-3 py-1.5 bg-zinc-900/60 border border-zinc-800/80 rounded-lg"
                      >
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Progressive Hints */}
                <div className="space-y-2 pt-2 border-t border-zinc-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-400">
                      Hints ({revealedHints}/{activeProblem.hints.length} revealed)
                    </span>
                    {revealedHints < activeProblem.hints.length && (
                      <button
                        onClick={() => setRevealedHints((h) => h + 1)}
                        className="text-xs font-semibold text-amber-400 hover:text-amber-300 transition-colors"
                      >
                        Reveal Hint {revealedHints + 1}
                      </button>
                    )}
                  </div>
                  {activeProblem.hints.slice(0, revealedHints).map((hint, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-xl text-xs text-amber-200/90 leading-relaxed"
                    >
                      <span className="font-bold text-amber-400 mr-1">Hint {idx + 1}:</span>
                      {hint}
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-zinc-800">
                  <button
                    onClick={handleAskHelp}
                    disabled={aiLoading}
                    className="w-full py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-300 hover:text-white hover:bg-zinc-800 hover:border-emerald-500/30 transition-all flex items-center justify-center gap-2 font-bold text-sm disabled:opacity-50"
                  >
                    {aiLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                    ) : (
                      <MessageSquare className="w-4 h-4 text-emerald-400" />
                    )}
                    Ask AI for Help
                  </button>
                </div>
              </>
            )}

            {activeTab === "solution" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-white mb-2">Optimal Approach</h3>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    {activeProblem.solutionExplanation}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Time Complexity
                    </span>
                    <p className="text-sm font-mono font-bold text-emerald-400 mt-0.5">
                      {activeProblem.timeComplexity}
                    </p>
                  </div>
                  <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Space Complexity
                    </span>
                    <p className="text-sm font-mono font-bold text-blue-400 mt-0.5">
                      {activeProblem.spaceComplexity}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      {LANGUAGE_LABELS[language]} Reference
                    </span>
                    <button
                      onClick={() => updateCode(activeProblem.referenceSolution[language])}
                      className="px-3 py-1 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 rounded-lg text-xs font-bold hover:bg-emerald-500/25 transition-all"
                    >
                      Load into Editor
                    </button>
                  </div>
                  <pre className="p-4 bg-zinc-900 border border-zinc-800 rounded-2xl text-xs font-mono text-zinc-200 overflow-x-auto leading-relaxed">
                    {activeProblem.referenceSolution[language]}
                  </pre>
                </div>
              </div>
            )}

            {activeTab === "submissions" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">Your Submissions</h3>
                  <span className="text-xs text-zinc-500">
                    {problemSubmissions.length} recorded
                  </span>
                </div>

                {problemSubmissions.length === 0 ? (
                  <div className="p-8 bg-zinc-900/40 border border-zinc-800 rounded-2xl text-center space-y-2">
                    <History className="w-8 h-8 text-zinc-600 mx-auto" />
                    <p className="text-sm text-zinc-400 font-medium">No submissions yet</p>
                    <p className="text-xs text-zinc-500">
                      Click <span className="text-emerald-400 font-bold">Submit</span> to run all
                      sample and hidden edge cases.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {problemSubmissions.map((sub) => {
                      const isAccepted = sub.status === "Accepted";
                      return (
                        <div
                          key={sub.id}
                          className="p-4 bg-zinc-900 border border-zinc-800 rounded-2xl space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-xs font-bold flex items-center gap-1.5 ${
                                isAccepted ? "text-emerald-400" : "text-red-400"
                              }`}
                            >
                              {isAccepted ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                <XCircle className="w-4 h-4" />
                              )}
                              {sub.status}
                            </span>
                            <span className="text-[11px] text-zinc-500">{sub.timestamp}</span>
                          </div>
                          <div className="flex items-center justify-between text-xs text-zinc-400">
                            <div className="flex items-center gap-3">
                              <span className="px-2 py-0.5 bg-zinc-950 border border-zinc-800 rounded font-mono text-[11px]">
                                {LANGUAGE_LABELS[sub.language]}
                              </span>
                              <span>
                                {sub.passedCount}/{sub.totalCount} tests
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {sub.runtimeMs}ms
                              </span>
                            </div>
                            <button
                              onClick={() => {
                                setLanguage(sub.language);
                                setDrafts((prev) => ({
                                  ...prev,
                                  [`${activeProblem.id}:${sub.language}`]: sub.code
                                }));
                              }}
                              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                            >
                              Restore Code
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Code Editor & Console */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Editor Toolbar */}
          <div className="h-12 bg-zinc-900/50 border-b border-zinc-800 flex items-center justify-between px-4 shrink-0">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 rounded-lg border border-zinc-700">
                <Code2 className="w-4 h-4 text-emerald-400" />
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as CodeLanguage)}
                  className="bg-zinc-800 border-none outline-none text-xs text-zinc-200 font-bold uppercase tracking-wider cursor-pointer"
                >
                  <option value="python">Python 3</option>
                  <option value="javascript">JavaScript</option>
                  <option value="typescript">TypeScript</option>
                  <option value="java">Java</option>
                </select>
              </div>
              <span className="text-[11px] text-zinc-500 hidden sm:inline">
                {language === "java"
                  ? "Evaluated via AI Java Sandbox"
                  : `Native ${LANGUAGE_LABELS[language]} Runtime`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleResetCode}
                title="Reset to starter code"
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                onClick={handleAiReview}
                disabled={aiLoading}
                title="Get AI code review & optimization tips"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-purple-500/10 border border-purple-500/30 text-purple-300 hover:bg-purple-500/20 rounded-lg transition-all disabled:opacity-50"
              >
                {aiLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Zap className="w-3.5 h-3.5" />
                )}
                <span>AI Review</span>
              </button>
            </div>
          </div>

          {/* Monaco Editor */}
          <div className="flex-1 min-h-0 relative">
            <Editor
              height="100%"
              path={`${activeProblem.id}.${LANGUAGE_EXTENSIONS[language]}`}
              language={language}
              theme="vs-dark"
              value={code}
              onChange={(val) => updateCode(val ?? "")}
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                padding: { top: 16 },
                tabSize: language === "python" ? 4 : 2
              }}
            />
          </div>

          {/* Console / Test Runner Panel */}
          <div className="h-[42%] min-h-[220px] border-t border-zinc-800 flex flex-col bg-zinc-950 shrink-0">
            <div className="h-11 bg-zinc-900/50 border-b border-zinc-800 flex items-center justify-between px-4 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setConsoleView("tests")}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all ${
                    consoleView === "tests"
                      ? "bg-zinc-800 text-white"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  Test Results
                </button>
                {(aiResponse || aiLoading) && (
                  <button
                    onClick={() => setConsoleView("ai")}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all ${
                      consoleView === "ai"
                        ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                        : "text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Mentor
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => executeCode("run")}
                  disabled={isRunning}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-bold transition-all disabled:opacity-50"
                >
                  {isRunning && runningMode === "run" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  Run
                </button>
                <button
                  onClick={() => executeCode("submit")}
                  disabled={isRunning}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 rounded-lg text-xs font-bold transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)] disabled:opacity-50"
                >
                  {isRunning && runningMode === "submit" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  Submit
                </button>
              </div>
            </div>

            <div className="flex-1 p-4 overflow-y-auto custom-scrollbar">
              {consoleView === "ai" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      {aiTitle}
                    </h4>
                    <button
                      onClick={() => setConsoleView("tests")}
                      className="p-1 text-zinc-500 hover:text-white rounded"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {aiLoading ? (
                    <div className="flex items-center gap-2 text-sm text-zinc-400 py-4">
                      <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
                      Analyzing your code...
                    </div>
                  ) : (
                    <div className="prose prose-invert prose-sm max-w-none text-zinc-300">
                      <ReactMarkdown>{aiResponse || ""}</ReactMarkdown>
                    </div>
                  )}
                </div>
              ) : isRunning ? (
                <div className="flex items-center gap-2.5 text-sm text-zinc-400 font-mono py-4">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  {runningMode === "submit"
                    ? "Running all sample and hidden test cases..."
                    : "Running sample test cases..."}
                </div>
              ) : execError ? (
                <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-xs font-mono text-red-300 whitespace-pre-wrap">
                  {execError}
                </div>
              ) : !execResult ? (
                <div className="text-xs font-mono text-zinc-500 space-y-2 py-2">
                  <p>&gt; Ready. Click Run to test sample cases, or Submit to evaluate all hidden edge cases.</p>
                  <p className="text-zinc-600">
                    Entrypoint function: <span className="text-zinc-400">{activeProblem.functionName}</span>
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Overall Verdict Banner */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-base font-bold flex items-center gap-2 ${
                          execResult.status === "Accepted" ? "text-emerald-400" : "text-red-400"
                        }`}
                      >
                        {execResult.status === "Accepted" ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          <XCircle className="w-5 h-5" />
                        )}
                        {execResult.status}
                      </span>
                      <span className="text-xs text-zinc-400 font-mono">
                        {execResult.passedCount} / {execResult.totalCount} test cases passed
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-zinc-500 font-mono">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Runtime: {execResult.runtimeMs}ms
                      </span>
                      <span className="px-2 py-0.5 bg-zinc-900 border border-zinc-800 rounded">
                        {execResult.judgeMode === "native" ? "Native Sandbox" : "AI Java Judge"}
                      </span>
                    </div>
                  </div>

                  {execResult.compileError ? (
                    <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-xs font-mono text-red-300 whitespace-pre-wrap">
                      {execResult.compileError}
                    </div>
                  ) : (
                    <>
                      {/* Test Case Tabs */}
                      <div className="flex flex-wrap items-center gap-2">
                        {execResult.results.map((tc, idx) => (
                          <button
                            key={tc.index}
                            onClick={() => setSelectedCaseIdx(idx)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border flex items-center gap-1.5 transition-all ${
                              selectedCaseIdx === idx
                                ? "bg-zinc-800 border-zinc-600 text-white"
                                : "bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-white"
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                tc.passed ? "bg-emerald-400" : "bg-red-400"
                              }`}
                            />
                            Case {tc.index}
                            {!tc.isSample && (
                              <span className="text-[10px] text-zinc-500">(Hidden)</span>
                            )}
                          </button>
                        ))}
                      </div>

                      {activeCase && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
                          <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl space-y-1">
                            <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                              Input
                            </span>
                            <p className="text-zinc-200 break-all">{activeCase.input}</p>
                          </div>
                          <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl space-y-1">
                            <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                              Your Output
                            </span>
                            <p
                              className={`break-all ${
                                activeCase.passed ? "text-emerald-400" : "text-red-400"
                              }`}
                            >
                              {activeCase.error ? activeCase.error : activeCase.actual}
                            </p>
                          </div>
                          <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl space-y-1">
                            <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                              Expected
                            </span>
                            <p className="text-emerald-400 break-all">{activeCase.expected}</p>
                          </div>
                        </div>
                      )}

                      {activeCase?.stdout && (
                        <div className="p-3 bg-zinc-900/70 border border-zinc-800 rounded-xl space-y-1 text-xs font-mono">
                          <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                            Console Stdout
                          </span>
                          <pre className="text-zinc-300 whitespace-pre-wrap">{activeCase.stdout}</pre>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
