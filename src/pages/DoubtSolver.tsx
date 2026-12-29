import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import {
  Send,
  Bot,
  User,
  Sparkles,
  Code,
  BookOpen,
  Trash2,
  Copy,
  Check,
  Paperclip,
  X,
  RotateCcw,
  AlertCircle,
  Terminal,
  Upload,
  Layers,
  Zap,
} from "lucide-react";

import { useAuth } from "../App";
import { solveDoubtStream } from "../services/geminiService";

interface Message {
  id: string;
  role: "user" | "ai";
  text: string;
  codeAttachment?: string;
  timestamp: Date;
}

const FOCUS_TOPICS = [
  "Auto",
  "DSA & Algorithms",
  "Debugging Code",
  "System Design",
  "React & TypeScript",
  "SQL & Databases",
] as const;

const STARTER_PROMPTS = [
  {
    label: "React useEffect Stale State",
    topic: "React & TypeScript",
    prompt: "Why does useEffect capture stale state in closures, and how do I fix it cleanly?",
    icon: Code,
  },
  {
    label: "3Sum vs Two Sum Complexity",
    topic: "DSA & Algorithms",
    prompt: "Walk me through the optimal Two-Pointer 3Sum solution with time & space complexity and duplicate handling.",
    icon: BookOpen,
  },
  {
    label: "Design a Rate Limiter",
    topic: "System Design",
    prompt: "How do I design a distributed Redis rate limiter (Token Bucket vs Sliding Window) for an API gateway?",
    icon: Layers,
  },
];

const FOLLOW_UP_CHIPS = [
  "Walk through edge cases",
  "Show time & space complexity",
  "Give a concrete code example",
  "Explain with a simpler analogy",
];

const WELCOME_MESSAGE: Message = {
  id: "welcome",
  role: "ai",
  text: "Hello! I'm your **AI Technical Mentor**. Ask any question about algorithms, debugging, system design, React, or SQL—or attach code/error logs with the paperclip icon for an exact line-by-line fix.",
  timestamp: new Date(),
};

const CodeBlockWithCopy: React.FC<{ className?: string; children?: React.ReactNode }> = ({
  className,
  children,
}) => {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || "");
  const codeText = String(children ?? "").replace(/\n$/, "");

  if (!match && !codeText.includes("\n")) {
    return (
      <code className="px-1.5 py-0.5 rounded bg-zinc-800 text-emerald-300 font-mono text-xs">
        {children}
      </code>
    );
  }

  return (
    <div className="my-3 rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-950">
      <div className="flex items-center justify-between px-4 py-2 bg-zinc-900/90 border-b border-zinc-800">
        <span className="text-[10px] font-mono font-bold uppercase text-zinc-400">
          {match?.[1] || "code"}
        </span>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(codeText);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
          className="text-[11px] font-bold text-zinc-400 hover:text-white flex items-center gap-1"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-xs font-mono text-zinc-200 leading-relaxed">
        <code>{codeText}</code>
      </pre>
    </div>
  );
};

export const DoubtSolver: React.FC = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [focusTopic, setFocusTopic] = useState<(typeof FOCUS_TOPICS)[number]>("Auto");
  const [mentorMode, setMentorMode] = useState<"fast" | "deep">("fast");
  const [showCodeDrawer, setShowCodeDrawer] = useState(false);
  const [codeSnippet, setCodeSnippet] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<{
    message: string;
    lastQuestion: string;
    lastCode: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  
  useEffect(() => {
    if (!user) {
      setMessages([WELCOME_MESSAGE]);
      return;
    }

    let cancelled = false;

    const loadDoubts = async () => {
      try {
        const token = await user.getIdToken();

        const response = await fetch("/api/doubts", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to load doubt history.");
        }

        const data = await response.json();

        if (cancelled) return;

        const msgs: Message[] = [];

        data.doubts.forEach((doubt: {
          id: number;
          question: string;
          answer: string;
          created_at: string;
        }) => {
          const timestamp = new Date(doubt.created_at);

          msgs.push({
            id: `${doubt.id}_user`,
            role: "user",
            text: doubt.question || "",
            timestamp,
          });

          msgs.push({
            id: `${doubt.id}_ai`,
            role: "ai",
            text: doubt.answer || "",
            timestamp,
          });
        });

        setMessages(msgs.length === 0 ? [WELCOME_MESSAGE] : msgs);
      } catch (error) {
        if (!cancelled) {
          console.warn("PostgreSQL doubt history could not be loaded:", error);
        }
      }
    };

    void loadDoubts();

    return () => {
      cancelled = true;
    };
  }, [user]);

  const sendQuestion = async (rawQuestion: string, rawCode: string) => {
    const cleanQuestion = rawQuestion.trim();
    const cleanCode = rawCode.trim();
    if (!cleanQuestion && !cleanCode) return;

    const effectiveQuestion =
      cleanQuestion || "Please analyze this code/error log, find any bugs, and show the fixed version.";

    setErrorBanner(null);
    setInput("");
    setCodeSnippet("");
    setShowCodeDrawer(false);
    setIsTyping(true);

    const displayUserText = cleanCode
      ? `${effectiveQuestion}\n\n\`\`\`\n${cleanCode}\n\`\`\``
      : effectiveQuestion;

    const optimisticAiId = `local_ai_${Date.now()}`;
    const optimisticUserMsg: Message = {
      id: `local_user_${Date.now()}`,
      role: "user",
      text: displayUserText,
      timestamp: new Date(),
    };

    const historySnapshot = messages
      .filter((m) => m.id !== "welcome")
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => {
      const base = prev.filter((m) => m.id !== "welcome");
      return [...base, optimisticUserMsg];
    });

    try {
      let streamedCreated = false;
      const aiResponse = await solveDoubtStream(
        effectiveQuestion,
        {
          topic: focusTopic,
          codeSnippet: cleanCode || undefined,
          history: historySnapshot,
          mode: mentorMode,
        },
        (partialText) => {
          setMessages((prev) => {
            if (!streamedCreated) {
              streamedCreated = true;
              return [
                ...prev,
                {
                  id: optimisticAiId,
                  role: "ai",
                  text: partialText,
                  timestamp: new Date(),
                },
              ];
            }
            return prev.map((m) => (m.id === optimisticAiId ? { ...m, text: partialText } : m));
          });
        }
      );

      const finalAnswer =
        aiResponse?.trim() || "I couldn't generate an answer. Please try rephrasing your doubt.";

      setMessages((prev) => {
        if (prev.some((m) => m.id === optimisticAiId)) {
          return prev.map((m) => (m.id === optimisticAiId ? { ...m, text: finalAnswer } : m));
        }
        return [
          ...prev,
          {
            id: optimisticAiId,
            role: "ai",
            text: finalAnswer,
            timestamp: new Date(),
          },
        ];
      });

      
      if (user) {
        try {
          const token = await user.getIdToken();
          const persistedQuestion = displayUserText.slice(0, 1950);

          const response = await fetch("/api/doubts", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              question: persistedQuestion,
              answer: finalAnswer,
            }),
          });

          if (!response.ok) {
            throw new Error("PostgreSQL could not save this doubt.");
          }
        } catch (persistErr) {
          console.warn("Answer available in session; PostgreSQL save skipped:", persistErr);
        }
      }
    } catch (error) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticAiId));
      const msg =
        error instanceof Error
          ? error.message
          : "Unable to reach the AI Doubt Solver right now. Please try again.";
      setErrorBanner({
        message: msg,
        lastQuestion: effectiveQuestion,
        lastCode: cleanCode,
      });
    } finally {
      setIsTyping(false);
    }
  };

  const handleSend = () => {
    if (isTyping) return;
    void sendQuestion(input, codeSnippet);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setCodeSnippet(text.slice(0, 12000));
      setShowCodeDrawer(true);
      if (!input.trim()) {
        setInput(`Review ${file.name} for bugs, edge cases, and improvements.`);
      }
    } catch {
      setErrorBanner({
        message: "Could not read that file. Please paste the code snippet directly.",
        lastQuestion: input,
        lastCode: codeSnippet,
      });
    } finally {
      e.target.value = "";
    }
  };

  
  const clearHistory = async () => {
    setErrorBanner(null);
    setMessages([WELCOME_MESSAGE]);

    if (!user) return;

    try {
      const token = await user.getIdToken();

      const response = await fetch("/api/doubts", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to clear PostgreSQL doubt history.");
      }
    } catch (error) {
      console.warn("Could not clear PostgreSQL doubt history:", error);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] ml-64 bg-zinc-950 overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-8 py-4 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
            <Bot className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">AI Doubt Solver</h2>
            <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Senior Technical Mentor · Context-Aware
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => setMentorMode("fast")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
                mentorMode === "fast"
                  ? "bg-emerald-500 text-zinc-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Zap className="w-3 h-3" />
              Fast
            </button>
            <button
              type="button"
              onClick={() => setMentorMode("deep")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
                mentorMode === "deep"
                  ? "bg-emerald-500 text-zinc-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Sparkles className="w-3 h-3" />
              Deep Mentor
            </button>
          </div>

          <select
            value={focusTopic}
            onChange={(e) => setFocusTopic(e.target.value as (typeof FOCUS_TOPICS)[number])}
            aria-label="Doubt focus area"
            className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs font-bold text-zinc-200 outline-none focus:border-emerald-500"
          >
            {FOCUS_TOPICS.map((t) => (
              <option key={t} value={t}>
                Focus: {t}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={clearHistory}
            title="Clear conversation history"
            className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chat Transcript */}
      <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 custom-scrollbar">
        <AnimatePresence mode="popLayout">
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`flex gap-3.5 max-w-[85%] ${
                  msg.role === "user" ? "flex-row-reverse" : "flex-row"
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-2xl flex-shrink-0 flex items-center justify-center border ${
                    msg.role === "user"
                      ? "bg-emerald-500 border-emerald-400 text-zinc-950"
                      : "bg-zinc-900 border-zinc-800 text-emerald-400"
                  }`}
                >
                  {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div className="space-y-1.5 min-w-0">
                  <div
                    className={`p-5 rounded-3xl text-sm leading-relaxed relative group ${
                      msg.role === "user"
                        ? "bg-emerald-500 text-zinc-950 font-medium rounded-tr-none whitespace-pre-wrap"
                        : "bg-zinc-900/90 text-zinc-200 border border-zinc-800 rounded-tl-none pr-12"
                    }`}
                  >
                    {msg.role === "ai" ? (
                      <div className="space-y-2.5 break-words">
                        <ReactMarkdown
                          components={{
                            h1: ({ children }) => (
                              <h3 className="text-base font-black text-white mt-3 mb-1">{children}</h3>
                            ),
                            h2: ({ children }) => (
                              <h4 className="text-sm font-black text-emerald-400 mt-3 mb-1">{children}</h4>
                            ),
                            h3: ({ children }) => (
                              <h5 className="text-sm font-bold text-white mt-2 mb-1">{children}</h5>
                            ),
                            p: ({ children }) => <p className="text-sm text-zinc-200 leading-relaxed">{children}</p>,
                            ul: ({ children }) => (
                              <ul className="list-disc pl-5 space-y-1 text-zinc-200">{children}</ul>
                            ),
                            ol: ({ children }) => (
                              <ol className="list-decimal pl-5 space-y-1 text-zinc-200">{children}</ol>
                            ),
                            li: ({ children }) => <li className="text-sm leading-relaxed">{children}</li>,
                            strong: ({ children }) => (
                              <strong className="font-bold text-white">{children}</strong>
                            ),
                            blockquote: ({ children }) => (
                              <blockquote className="border-l-2 border-emerald-500 pl-3 italic text-zinc-400">
                                {children}
                              </blockquote>
                            ),
                            code: ({ className, children }) => (
                              <CodeBlockWithCopy className={className}>{children}</CodeBlockWithCopy>
                            ),
                          }}
                        >
                          {msg.text}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      msg.text
                    )}

                    {msg.role === "ai" && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(msg.text, msg.id)}
                        className="absolute top-4 right-4 p-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 rounded-lg opacity-80 hover:opacity-100 transition-all"
                        title="Copy response"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>

                  <p
                    className={`text-[10px] text-zinc-500 font-medium ${
                      msg.role === "user" ? "text-right" : "text-left"
                    }`}
                  >
                    {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Follow-up Quick Chips after an AI response */}
        {!isTyping && messages.length > 1 && messages[messages.length - 1]?.role === "ai" && (
          <div className="flex flex-wrap gap-2 pl-12">
            {FOLLOW_UP_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => void sendQuestion(chip, "")}
                className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-xs font-semibold text-zinc-300 hover:text-emerald-400 transition-all"
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {isTyping && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3.5">
            <div className="w-9 h-9 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-emerald-400">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-zinc-900 border border-zinc-800 px-5 py-4 rounded-3xl rounded-tl-none flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" />
              <span className="text-xs text-zinc-400 ml-1">Analyzing & verifying solution...</span>
            </div>
          </motion.div>
        )}

        {errorBanner && (
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
              <span>{errorBanner.message}</span>
            </div>
            <button
              type="button"
              onClick={() => void sendQuestion(errorBanner.lastQuestion, errorBanner.lastCode)}
              className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Composer */}
      <div className="p-6 bg-zinc-950 border-t border-zinc-800">
        <div className="max-w-4xl mx-auto space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {STARTER_PROMPTS.map((suggestion) => (
              <button
                key={suggestion.label}
                type="button"
                onClick={() => {
                  setFocusTopic(suggestion.topic as (typeof FOCUS_TOPICS)[number]);
                  setInput(suggestion.prompt);
                }}
                className="flex items-center gap-2 px-3.5 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs font-bold text-zinc-400 hover:text-white hover:border-zinc-700 transition-all whitespace-nowrap"
              >
                <suggestion.icon className="w-3.5 h-3.5 text-emerald-400" />
                {suggestion.label}
              </button>
            ))}
          </div>

          {showCodeDrawer && (
            <div className="p-3.5 bg-zinc-900 border border-zinc-800 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  Attached Code / Error Stack Trace
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-[11px] font-bold text-zinc-200 flex items-center gap-1"
                  >
                    <Upload className="w-3 h-3" />
                    Load File
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCodeDrawer(false)}
                    className="p-1 text-zinc-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <textarea
                rows={4}
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                placeholder="Paste your code snippet, SQL query, or error stack trace here..."
                className="w-full p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-mono text-zinc-200 outline-none focus:border-emerald-500 resize-y"
              />
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".ts,.tsx,.js,.jsx,.py,.java,.cpp,.c,.go,.rs,.sql,.json,.txt,.md"
            onChange={handleFileUpload}
            className="hidden"
          />

          <div className="relative group">
            <div className="absolute inset-0 bg-emerald-500/15 blur-2xl rounded-3xl opacity-0 group-focus-within:opacity-100 transition-all duration-500 pointer-events-none" />
            <div className="relative flex items-end gap-3 p-3 bg-zinc-900 border border-zinc-800 rounded-3xl focus-within:border-emerald-500/50 transition-all">
              <button
                type="button"
                onClick={() => setShowCodeDrawer((prev) => !prev)}
                title="Attach code snippet or error log"
                className={`p-2.5 rounded-xl transition-all ${
                  showCodeDrawer || codeSnippet.trim()
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "text-zinc-500 hover:text-zinc-200"
                }`}
              >
                <Paperclip className="w-5 h-5" />
              </button>

              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Ask your technical doubt here... (Enter to send, Shift+Enter for new line)"
                className="flex-1 bg-transparent border-none outline-none text-sm text-zinc-200 py-2 px-1 placeholder:text-zinc-600 resize-none max-h-32"
              />

              <button
                type="button"
                onClick={handleSend}
                disabled={(!input.trim() && !codeSnippet.trim()) || isTyping}
                className="p-3 bg-emerald-500 text-zinc-950 rounded-2xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 disabled:hover:bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.2)]"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>

          <p className="text-[10px] text-zinc-600 text-center font-medium">
            Attach code or stack traces with the paperclip icon for exact line-by-line debugging.
          </p>
        </div>
      </div>
    </div>
  );
};
