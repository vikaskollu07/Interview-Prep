import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  Filter,
  ChevronRight,
  ChevronLeft,
  PlayCircle,
  BookOpen,
  Clock,
  Star,
  Database,
  Cpu,
  Globe,
  Cloud,
  Terminal,
  PenTool,
  LucideIcon,
  CheckCircle2,
  X,
  ArrowRight,
  Lock,
  User,
  ExternalLink,
  Download,
  FileText,
  RotateCcw
} from "lucide-react";
import { COURSES } from "../constants";

import { useAuth } from "../App";

const iconMap: Record<string, LucideIcon> = {
  Database,
  Cpu,
  Globe,
  Cloud,
  Terminal,
  PenTool,
  Lock,
  CheckCircle2,
  User
};

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
}

interface CourseModule {
  id: string;
  title: string;
  duration: string;
  videoUrl?: string;
  overview?: string;
  quiz?: QuizQuestion[];
}

type CourseItem = (typeof COURSES)[number];

interface CourseProgress {
  userId: string;
  courseId: string;
  completedModules: string[];
  lastAccessed: string;
  status: "in-progress" | "completed";
}

const getYoutubeWatchUrl = (embedUrl?: string): string | null => {
  if (!embedUrl) return null;
  const match = embedUrl.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
  return match ? `https://www.youtube.com/watch?v=${match[1]}` : embedUrl;
};

const getEmbedSrc = (embedUrl?: string): string | null => {
  if (!embedUrl) return null;
  const sep = embedUrl.includes("?") ? "&" : "?";
  return `${embedUrl}${sep}rel=0&modestbranding=1`;
};

export const Courses: React.FC = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedLevel, setSelectedLevel] = useState("All");
  const [showFilters, setShowFilters] = useState(false);
  const [userProgress, setUserProgress] = useState<Record<string, CourseProgress>>({});
  const [selectedCourse, setSelectedCourse] = useState<CourseItem | null>(null);
  const [selectedModule, setSelectedModule] = useState<CourseModule | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [showCheatSheet, setShowCheatSheet] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const categories = [
    { name: "All", color: "#10b981" },
    { name: "Data", color: "#3b82f6" },
    { name: "AI", color: "#8b5cf6" },
    { name: "Web", color: "#ec4899" },
    { name: "Design", color: "#f59e0b" },
    { name: "Infrastructure", color: "#06b6d4" },
    { name: "Core", color: "#ef4444" },
    { name: "Business", color: "#14b8a6" }
  ];

  const levels = ["All", "Beginner", "Intermediate", "Advanced"];

  useEffect(() => {
    if (selectedModule) {
      setQuizAnswers({});
      setQuizSubmitted(false);
      setShowCheatSheet(false);
    }
  }, [selectedModule]);

  useEffect(() => {
    if (!user) {
      setUserProgress({});
      return;
    }

    let cancelled = false;

    const loadProgress = async () => {
      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/progress", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) throw new Error("Could not load course progress.");

        const data = await response.json();
        if (cancelled) return;

        const progress: Record<string, CourseProgress> = {};
        (data.progress || []).forEach((item: CourseProgress) => {
          if (item.courseId) progress[item.courseId] = item;
        });

        setUserProgress(progress);
        setSyncError(null);
      } catch (error) {
        console.error("Failed to load course progress:", error);
        if (!cancelled) {
          setSyncError("Progress sync is temporarily unavailable.");
        }
      }
    };

    loadProgress();
    return () => { cancelled = true; };
  }, [user]);

  const handleStartCourse = async (course: CourseItem) => {
    setSelectedCourse(course);
    if (!user) return;

    const path = "progress";
    const docId = `${user.uid}_${course.id}`;
    const currentProgress = userProgress[course.id];
    const now = new Date().toISOString();

    const payload: CourseProgress = currentProgress
      ? {
          userId: user.uid,
          courseId: course.id,
          completedModules: Array.isArray(currentProgress.completedModules)
            ? currentProgress.completedModules
            : [],
          lastAccessed: now,
          status: currentProgress.status === "completed" ? "completed" : "in-progress"
        }
      : {
          userId: user.uid,
          courseId: course.id,
          completedModules: [],
          lastAccessed: now,
          status: "in-progress"
        };

    // Optimistically update local progress immediately so UI responds cleanly
    setUserProgress((prev) => ({ ...prev, [course.id]: payload }));

    try {
      const token = await user.getIdToken();
      const response = await fetch(`/api/progress/${encodeURIComponent(course.id)}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          completedModules: payload.completedModules,
          status: payload.status,
        }),
      });
      if (!response.ok) throw new Error("Could not save course progress.");
      setSyncError(null);
    } catch (error) {
      console.error(error);
      setSyncError("Could not persist progress right now, but your lesson is ready.");
    }
  };

  const filteredCourses = COURSES.filter((course) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      course.title.toLowerCase().includes(q) ||
      course.description.toLowerCase().includes(q) ||
      course.category.toLowerCase().includes(q);
    const matchesCategory = selectedCategory === "All" || course.category === selectedCategory;
    const matchesLevel = selectedLevel === "All" || course.level === selectedLevel;
    return matchesSearch && matchesCategory && matchesLevel;
  });

  const handleToggleModuleComplete = async (advanceAfter = false) => {
    if (!selectedCourse || !selectedModule) return;

    const roadmap = (selectedCourse.roadmap || []) as CourseModule[];
    const currentIndex = roadmap.findIndex((m) => m.id === selectedModule.id);
    const existing = userProgress[selectedCourse.id];
    const existingCompleted = Array.isArray(existing?.completedModules)
      ? existing.completedModules
      : [];

    const alreadyCompleted = existingCompleted.includes(selectedModule.id);
    const updatedCompletedModules = alreadyCompleted
      ? existingCompleted
      : [...existingCompleted, selectedModule.id];

    const totalCount = roadmap.length || selectedCourse.modules;
    const isFinished = updatedCompletedModules.length >= totalCount;
    const nextStatus: "in-progress" | "completed" = isFinished ? "completed" : "in-progress";

    const payload: CourseProgress = {
      userId: user?.uid || "local",
      courseId: selectedCourse.id,
      completedModules: updatedCompletedModules,
      lastAccessed: new Date().toISOString(),
      status: nextStatus
    };

    setUserProgress((prev) => ({ ...prev, [selectedCourse.id]: payload }));

    if (user && !alreadyCompleted) {
      const path = "progress";
      const docId = `${user.uid}_${selectedCourse.id}`;
      try {
        const token = await user.getIdToken();
        const response = await fetch(`/api/progress/${encodeURIComponent(selectedCourse.id)}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            completedModules: payload.completedModules,
            status: payload.status,
          }),
        });
        if (!response.ok) throw new Error("Could not save course progress.");
        setSyncError(null);
      } catch (error) {
        console.error(error);
        setSyncError("Saved locally; cloud sync will retry when reconnected.");
      }
    }

    if (advanceAfter && currentIndex >= 0 && currentIndex < roadmap.length - 1) {
      setSelectedModule(roadmap[currentIndex + 1]);
    } else if (!alreadyCompleted) {
      if (currentIndex >= 0 && currentIndex < roadmap.length - 1) {
        setSelectedModule(roadmap[currentIndex + 1]);
      } else {
        setSelectedModule(null);
      }
    } else {
      setSelectedModule(null);
    }
  };

  const handleContinueLearning = () => {
    if (!selectedCourse) return;
    const roadmap = (selectedCourse.roadmap || []) as CourseModule[];
    if (roadmap.length === 0) return;
    const completed = userProgress[selectedCourse.id]?.completedModules || [];
    const nextIncomplete = roadmap.find((m) => !completed.includes(m.id)) || roadmap[0];
    setSelectedModule(nextIncomplete);
  };

  const handleDownloadNotes = () => {
    if (!selectedCourse || !selectedModule) return;
    const quizQuestions = selectedModule.quiz || [];
    const lines = [
      `# ${selectedCourse.title} — ${selectedModule.title}`,
      `Duration: ${selectedModule.duration} | Level: ${selectedCourse.level}`,
      "",
      "## Lesson Overview",
      selectedModule.overview || `Core concepts and hands-on patterns for ${selectedModule.title}.`,
      "",
      "## Watch Lesson",
      getYoutubeWatchUrl(selectedModule.videoUrl) || "Embedded lesson player",
      "",
      "## Knowledge Check",
      ...quizQuestions.flatMap((q, idx) => [
        `${idx + 1}. ${q.question}`,
        `   - Answer: ${q.options[q.correctAnswer]}`,
        ""
      ])
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedModule.id}-study-notes.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (selectedModule && selectedCourse) {
    const roadmap = (selectedCourse.roadmap || []) as CourseModule[];
    const currentIndex = roadmap.findIndex((m) => m.id === selectedModule.id);
    const prevModule = currentIndex > 0 ? roadmap[currentIndex - 1] : null;
    const nextModule = currentIndex >= 0 && currentIndex < roadmap.length - 1 ? roadmap[currentIndex + 1] : null;
    const completedIds = userProgress[selectedCourse.id]?.completedModules || [];
    const isCompleted = completedIds.includes(selectedModule.id);
    const activeQuiz: QuizQuestion[] =
      selectedModule.quiz && selectedModule.quiz.length > 0
        ? selectedModule.quiz
        : [
            {
              question: `What is the primary goal of ${selectedModule.title}?`,
              options: [
                "Increased performance",
                "Better maintainability",
                "Scalable architecture",
                "All of the above"
              ],
              correctAnswer: 3
            }
          ];
    const quizScore = activeQuiz.reduce(
      (acc, q, idx) => (quizAnswers[idx] === q.correctAnswer ? acc + 1 : acc),
      0
    );
    const embedSrc = getEmbedSrc(selectedModule.videoUrl);
    const watchUrl = getYoutubeWatchUrl(selectedModule.videoUrl);

    return (
      <div className="p-8 space-y-8 ml-64 bg-zinc-950 min-h-screen">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSelectedModule(null)}
              title="Back to roadmap"
              className="p-2 bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-400 hover:text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold mb-0.5">
                <span>
                  Lesson {currentIndex + 1} of {roadmap.length}
                </span>
                <span>•</span>
                <span>{selectedModule.duration}</span>
              </div>
              <h2 className="text-2xl font-bold text-white tracking-tight">{selectedModule.title}</h2>
              <p className="text-zinc-500 text-sm">{selectedCourse.title}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {prevModule && (
              <button
                onClick={() => setSelectedModule(prevModule)}
                className="px-4 py-2 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-xl text-sm font-semibold hover:text-white hover:border-zinc-700 transition-all flex items-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
            )}
            <button
              onClick={() => handleToggleModuleComplete(false)}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
                isCompleted
                  ? "bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/25"
                  : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {isCompleted ? "Completed" : nextModule ? "Complete & Next" : "Mark as Complete"}
            </button>
            {nextModule && (
              <button
                onClick={() => setSelectedModule(nextModule)}
                className="px-4 py-2 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-xl text-sm font-semibold hover:text-white hover:border-zinc-700 transition-all flex items-center gap-1.5"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {syncError && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300">
            {syncError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden">
              <div className="aspect-video bg-zinc-950 relative">
                {embedSrc ? (
                  <iframe
                    key={selectedModule.id}
                    src={embedSrc}
                    title={selectedModule.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-zinc-500 p-6 text-center">
                    <PlayCircle className="w-16 h-16 text-emerald-500/40" />
                    <p className="text-sm font-medium text-zinc-300">
                      Video stream is unavailable for this module.
                    </p>
                  </div>
                )}
              </div>
              {watchUrl && (
                <div className="px-6 py-3 bg-zinc-900/90 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-zinc-400">
                    Playing video lesson • Trouble viewing inside embedded player?
                  </span>
                  <a
                    href={watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
                  >
                    Watch on YouTube
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>

            <div className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-[32px] space-y-6">
              <h3 className="text-xl font-bold text-white">Lesson Overview</h3>
              <div className="prose prose-invert max-w-none text-zinc-400 leading-relaxed">
                <p>
                  {selectedModule.overview ||
                    `In this lesson, we will dive deep into the core concepts of ${selectedModule.title}. We'll cover the fundamental principles, architectural patterns, and practical implementations that you'll need to master this topic.`}
                </p>
                <ul className="space-y-2 mt-4">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Understand the core concepts behind {selectedModule.title}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Apply industry best practices for production workflows</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Verify understanding with the interactive knowledge quiz</span>
                  </li>
                </ul>
              </div>
            </div>

            {showCheatSheet && (
              <div className="p-8 bg-blue-500/5 border border-blue-500/20 rounded-[32px] space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-bold text-blue-300 flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Key Concepts Cheat Sheet — {selectedModule.title}
                  </h4>
                  <button
                    onClick={() => setShowCheatSheet(false)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  {selectedModule.overview}
                </p>
                <div className="space-y-2 pt-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Must-Know Takeaways
                  </p>
                  {activeQuiz.map((q, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-zinc-950/80 border border-zinc-800 rounded-xl text-xs text-zinc-300"
                    >
                      <span className="font-semibold text-blue-400">{q.question}</span>
                      <p className="mt-1 text-emerald-400">
                        Key Answer: {q.options[q.correctAnswer]}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-[32px] space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-white flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-emerald-400" />
                  Quick Quiz
                </h4>
                {quizSubmitted && (
                  <button
                    onClick={() => {
                      setQuizAnswers({});
                      setQuizSubmitted(false);
                    }}
                    className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retake
                  </button>
                )}
              </div>
              <div className="space-y-6">
                {activeQuiz.map((q, qIdx) => (
                  <div key={qIdx} className="space-y-3">
                    <p className="text-sm text-zinc-300 font-medium">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = quizAnswers[qIdx] === optIdx;
                        const isCorrect = q.correctAnswer === optIdx;
                        let borderClass = "border-zinc-800";
                        let bgClass = "bg-zinc-950";
                        let textClass = "text-zinc-400";

                        if (quizSubmitted) {
                          if (isCorrect) {
                            borderClass = "border-emerald-500/50";
                            bgClass = "bg-emerald-500/10";
                            textClass = "text-emerald-400";
                          } else if (isSelected && !isCorrect) {
                            borderClass = "border-red-500/50";
                            bgClass = "bg-red-500/10";
                            textClass = "text-red-400";
                          }
                        } else if (isSelected) {
                          borderClass = "border-emerald-500/50";
                          bgClass = "bg-emerald-500/5";
                          textClass = "text-white";
                        }

                        return (
                          <button
                            key={optIdx}
                            disabled={quizSubmitted}
                            onClick={() =>
                              setQuizAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                            }
                            className={`w-full p-4 border rounded-2xl text-left text-sm transition-all ${borderClass} ${bgClass} ${textClass} ${
                              !quizSubmitted ? "hover:border-emerald-500/30 hover:text-white" : ""
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span>{opt}</span>
                              {quizSubmitted && isCorrect && (
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                              )}
                              {quizSubmitted && isSelected && !isCorrect && (
                                <X className="w-4 h-4 shrink-0" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {!quizSubmitted && (
                  <button
                    onClick={() => setQuizSubmitted(true)}
                    disabled={Object.keys(quizAnswers).length < activeQuiz.length}
                    className="w-full py-3 bg-emerald-500 text-zinc-950 rounded-xl font-bold text-sm hover:bg-emerald-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Submit Quiz
                  </button>
                )}

                {quizSubmitted && (
                  <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
                    <p className="text-xs text-emerald-400 font-semibold text-center">
                      Score: {quizScore} / {activeQuiz.length} —{" "}
                      {quizScore === activeQuiz.length
                        ? "Perfect! You mastered this lesson."
                        : "Review the highlighted answers above or retake the quiz."}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-[32px] space-y-4">
              <h4 className="font-bold text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-400" />
                Resources
              </h4>
              <div className="space-y-2">
                <button
                  onClick={handleDownloadNotes}
                  className="w-full flex items-center justify-between p-3 bg-zinc-950 rounded-xl border border-zinc-800 text-xs text-zinc-300 hover:text-white hover:border-emerald-500/40 transition-all"
                >
                  <span className="flex items-center gap-2">
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    Lesson Study Notes (.md)
                  </span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  onClick={() => setShowCheatSheet((prev) => !prev)}
                  className="w-full flex items-center justify-between p-3 bg-zinc-950 rounded-xl border border-zinc-800 text-xs text-zinc-300 hover:text-white hover:border-blue-500/40 transition-all"
                >
                  <span className="flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-blue-400" />
                    {showCheatSheet ? "Hide Key Concepts Sheet" : "View Key Concepts Sheet"}
                  </span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-[32px] space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Course Modules
              </h4>
              <div className="space-y-2">
                {roadmap.map((m, idx) => {
                  const done = completedIds.includes(m.id);
                  const active = m.id === selectedModule.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setSelectedModule(m)}
                      className={`w-full p-3 rounded-xl border text-left text-xs flex items-center justify-between transition-all ${
                        active
                          ? "bg-emerald-500/10 border-emerald-500/40 text-white font-semibold"
                          : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700"
                      }`}
                    >
                      <span className="truncate pr-2">
                        {idx + 1}. {m.title}
                      </span>
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <PlayCircle className="w-4 h-4 text-zinc-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8 ml-64 bg-zinc-950 min-h-screen">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Learning Hub</h2>
          <p className="text-zinc-500 mt-1">Explore our industry-standard courses and roadmaps.</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-emerald-400 transition-all" />
            <input
              type="text"
              placeholder="Search courses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-200 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 w-64 transition-all"
            />
          </div>
          <button
            onClick={() => setShowFilters((prev) => !prev)}
            title="Filter by difficulty level"
            className={`relative p-2 border rounded-xl transition-all ${
              showFilters || selectedLevel !== "All"
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800"
            }`}
          >
            <Filter className="w-5 h-5" />
            {selectedLevel !== "All" && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-500 rounded-full" />
            )}
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="flex flex-wrap items-center gap-2 p-4 bg-zinc-900/60 border border-zinc-800 rounded-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 mr-2">
            Difficulty:
          </span>
          {levels.map((lvl) => (
            <button
              key={lvl}
              onClick={() => setSelectedLevel(lvl)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all border ${
                selectedLevel === lvl
                  ? "bg-emerald-500 text-zinc-950 border-emerald-500"
                  : "bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white"
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {categories.map((cat) => (
          <button
            key={cat.name}
            onClick={() => setSelectedCategory(cat.name)}
            className="px-4 py-1.5 rounded-full text-sm font-medium transition-all whitespace-nowrap border"
            style={{
              backgroundColor: selectedCategory === cat.name ? cat.color : "transparent",
              color: selectedCategory === cat.name ? "#09090b" : "#71717a",
              borderColor: selectedCategory === cat.name ? cat.color : "#27272a"
            }}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {filteredCourses.length === 0 ? (
        <div className="p-12 bg-zinc-900/40 border border-zinc-800 rounded-3xl text-center space-y-3">
          <p className="text-zinc-300 font-semibold">No courses match your filters.</p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("All");
              setSelectedLevel("All");
            }}
            className="px-4 py-2 bg-emerald-500 text-zinc-950 rounded-xl text-xs font-bold hover:bg-emerald-400 transition-all"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredCourses.map((course, i) => {
              const Icon = iconMap[course.icon] || BookOpen;
              const progress = userProgress[course.id];
              const completedCount = progress?.completedModules?.length || 0;
              const totalModules = course.roadmap?.length || course.modules;
              const progressPercent = Math.min(
                100,
                Math.round((completedCount / totalModules) * 100)
              );

              return (
                <motion.div
                  key={course.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2, delay: i * 0.03 }}
                  onClick={() => handleStartCourse(course)}
                  className="group p-6 bg-zinc-900/50 border border-zinc-800 rounded-3xl hover:border-emerald-500/30 hover:bg-zinc-900 transition-all cursor-pointer relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-100 transition-all translate-x-4 group-hover:translate-x-0">
                    <PlayCircle className="w-8 h-8 text-emerald-500" />
                  </div>

                  <div className="flex items-center gap-4 mb-6">
                    <div className="p-3 bg-zinc-800 rounded-2xl group-hover:bg-emerald-500/10 transition-all">
                      <Icon className="w-6 h-6 text-zinc-400 group-hover:text-emerald-400" />
                    </div>
                    <div>
                      <span className="px-2 py-0.5 bg-zinc-800 text-zinc-500 text-[10px] font-bold uppercase tracking-wider rounded border border-zinc-700">
                        {course.level}
                      </span>
                      <h3 className="text-lg font-bold text-white mt-1 group-hover:text-emerald-400 transition-all">
                        {course.title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-zinc-500 text-sm line-clamp-2 mb-6 leading-relaxed">
                    {course.description}
                  </p>

                  {progress && (
                    <div className="mb-6 space-y-2">
                      <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider">
                        <span className="text-zinc-500">
                          {progressPercent === 100 ? "Completed" : "Progress"}
                        </span>
                        <span className="text-emerald-400">{progressPercent}%</span>
                      </div>
                      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-6 border-t border-zinc-800/50">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{totalModules} Modules</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{course.duration}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-amber-400 font-bold text-sm">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      <span>4.9</span>
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStartCourse(course);
                    }}
                    className="mt-6 w-full py-2.5 bg-zinc-800 group-hover:bg-emerald-500 text-zinc-400 group-hover:text-zinc-950 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all"
                  >
                    {progressPercent === 100
                      ? "Review Roadmap"
                      : progress
                        ? "Continue Roadmap"
                        : "Start Roadmap"}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Roadmap Modal */}
      <AnimatePresence>
        {selectedCourse && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedCourse(null)}
              className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-4xl bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              <div className="p-8 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-emerald-500/10 rounded-2xl">
                    {React.createElement(iconMap[selectedCourse.icon] || BookOpen, {
                      className: "w-6 h-6 text-emerald-400"
                    })}
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-white">
                      {selectedCourse.title} Roadmap
                    </h3>
                    <p className="text-zinc-500 text-sm">
                      Master {selectedCourse.title.toLowerCase()} step-by-step.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedCourse(null)}
                  className="p-2 hover:bg-zinc-800 rounded-full text-zinc-500 hover:text-white transition-all"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-1">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                      Duration
                    </span>
                    <p className="text-white font-bold">{selectedCourse.duration}</p>
                  </div>
                  <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-1">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                      Modules
                    </span>
                    <p className="text-white font-bold">
                      {selectedCourse.roadmap?.length || selectedCourse.modules} Total
                    </p>
                  </div>
                  <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-1">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                      Level
                    </span>
                    <p className="text-emerald-400 font-bold">{selectedCourse.level}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-lg font-bold text-white flex items-center gap-2">
                    <Layers className="w-5 h-5 text-emerald-400" />
                    Curriculum Path
                  </h4>

                  <div className="space-y-3">
                    {(selectedCourse.roadmap as CourseModule[])?.map((module, idx) => {
                      const completedModules =
                        userProgress[selectedCourse.id]?.completedModules || [];
                      const isDone = completedModules.includes(module.id);

                      return (
                        <div
                          key={module.id}
                          onClick={() => setSelectedModule(module)}
                          className="group p-4 bg-zinc-950 border border-zinc-800 rounded-2xl flex items-center justify-between hover:border-emerald-500/30 transition-all cursor-pointer"
                        >
                          <div className="flex items-center gap-4">
                            <div
                              className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-bold transition-all ${
                                isDone
                                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                                  : "bg-zinc-900 border-zinc-800 text-zinc-500 group-hover:text-emerald-400 group-hover:border-emerald-500/30"
                              }`}
                            >
                              {idx + 1}
                            </div>
                            <div>
                              <h5 className="text-sm font-bold text-zinc-200 group-hover:text-white transition-all">
                                {module.title}
                              </h5>
                              <span className="text-[10px] text-zinc-500">
                                {module.duration} • Video Lesson & Quiz
                              </span>
                            </div>
                          </div>
                          {isDone ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                          ) : (
                            <PlayCircle className="w-5 h-5 text-zinc-500 group-hover:text-emerald-400 transition-colors shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-6 bg-emerald-500/5 border border-emerald-500/20 rounded-3xl space-y-4">
                  <h4 className="font-bold text-emerald-400">Interactive Video & Quiz Studio</h4>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    Watch curated video tutorials for every module, review key concepts, and test
                    your understanding with built-in quizzes while tracking your completion.
                  </p>
                  <button
                    onClick={handleContinueLearning}
                    className="w-full py-3 bg-emerald-500 text-zinc-950 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-emerald-400 transition-all"
                  >
                    {(userProgress[selectedCourse.id]?.completedModules?.length || 0) === 0
                      ? "Start First Lesson"
                      : (userProgress[selectedCourse.id]?.completedModules?.length || 0) >=
                          (selectedCourse.roadmap?.length || selectedCourse.modules)
                        ? "Review Course Lessons"
                        : "Continue Learning"}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Layers: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
    <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
    <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
  </svg>
);
