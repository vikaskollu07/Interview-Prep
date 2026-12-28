import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MessageSquare,
  Play,
  StopCircle,
  Send,
  CheckCircle2,
  AlertCircle,
  Zap,
  BarChart3,
  User,
  Bot,
  Volume2,
  VolumeX,
  Clock,
  Sparkles,
  Lightbulb,
  Loader2,
  Trash2,
  History,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { collection, addDoc, getDocs, deleteDoc, doc, query, where, limit, Timestamp } from "firebase/firestore";
import { useAuth } from "../App";
import {
  requestInterviewTurn,
  evaluateMockInterviewSession,
  type InterviewChatMessageClient,
} from "../services/geminiService";

interface FeedbackReport {
  confidence: number;
  clarity: number;
  grammar: number;
  technical: number;
  overallSummary?: string;
  strengths?: string[];
  suggestions: string[];
  role?: string;
  difficulty?: string;
  durationSeconds?: number;
}

interface PastInterviewRecord {
  id: string;
  type: string;
  score: number;
  timestampMs: number;
  feedback: FeedbackReport;
}

type InterviewTrack = "Technical Interview" | "Behavioral Interview" | "System Design";
type DifficultyLevel = "Junior" | "Mid-Level" | "Senior";
type MediaStatus = "idle" | "ready" | "audio-only" | "error";

const INTERVIEW_TRACKS: {
  id: InterviewTrack;
  desc: string;
  icon: React.FC<{ className?: string }>;
  color: string;
  bg: string;
}[] = [
  {
    id: "Technical Interview",
    desc: "DSA, problem solving, core CS fundamentals, and stack-specific engineering questions.",
    icon: Zap,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
  },
  {
    id: "Behavioral Interview",
    desc: "Leadership, conflict resolution, ownership, and STAR-method situational storytelling.",
    icon: User,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
  },
  {
    id: "System Design",
    desc: "Scalability, data modeling, caching, reliability, and distributed architecture trade-offs.",
    icon: BarChart3,
    color: "text-purple-400",
    bg: "bg-purple-500/10",
  },
];

const TARGET_ROLES = [
  "Software Engineer",
  "Frontend Engineer",
  "Backend Engineer",
  "Full Stack Developer",
  "Data Scientist",
  "AI / ML Engineer",
  "DevOps / Cloud Engineer",
  "Product Manager",
];

const DIFFICULTY_LEVELS: DifficultyLevel[] = ["Junior", "Mid-Level", "Senior"];
const QUESTION_COUNTS = [3, 5, 7];

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  0: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function formatTimer(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const MockInterview: React.FC = () => {
  const { user } = useAuth();

  // Setup selections
  const [selectedTrack, setSelectedTrack] = useState<InterviewTrack>("Technical Interview");
  const [targetRole, setTargetRole] = useState<string>("Software Engineer");
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("Mid-Level");
  const [maxQuestions, setMaxQuestions] = useState<number>(5);

  // Active interview state
  const [isInterviewing, setIsInterviewing] = useState(false);
  const [isTextOnly, setIsTextOnly] = useState(false);
  const [isMicOn, setIsMicOn] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(false);
  const [hasVideoTrack, setHasVideoTrack] = useState(false);
  const [hasAudioTrack, setHasAudioTrack] = useState(false);
  const [mediaStatus, setMediaStatus] = useState<MediaStatus>("idle");
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);

  // Conversation state
  const [messages, setMessages] = useState<InterviewChatMessageClient[]>([]);
  const [draftAnswer, setDraftAnswer] = useState("");
  const [questionNumber, setQuestionNumber] = useState(0);
  const [currentTopic, setCurrentTopic] = useState<string>("");
  const [currentHint, setCurrentHint] = useState<string | undefined>(undefined);
  const [showHint, setShowHint] = useState(false);
  const [interviewCompletePrompt, setInterviewCompletePrompt] = useState(false);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Voice features (Web Speech API)
  const [isDictating, setIsDictating] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(false);

  // Analysis & results state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackReport | null>(null);
  const [saveWarning, setSaveWarning] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);

  // Past history from Firestore
  const [historyItems, setHistoryItems] = useState<PastInterviewRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSpeechSupported(Boolean(getSpeechRecognitionCtor()));
  }, []);

  const stopSpeechSynthesis = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakMessage = useCallback(
    (text: string) => {
      if (!ttsEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Ignore TTS failures silently
      }
    },
    [ttsEnabled]
  );

  const stopDictation = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop race
      }
      recognitionRef.current = null;
    }
    setIsDictating(false);
  }, []);

  const stopMediaStream = useCallback(() => {
    stopDictation();
    stopSpeechSynthesis();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setHasVideoTrack(false);
    setHasAudioTrack(false);
  }, [stopDictation, stopSpeechSynthesis]);

  // Cleanup only on unmount
  useEffect(() => {
    return () => {
      stopMediaStream();
    };
  }, [stopMediaStream]);

  // Re-attach video stream whenever video element mounts or toggles on
  useEffect(() => {
    if (isInterviewing && !isTextOnly && isVideoOn && hasVideoTrack && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
      }
      videoRef.current.play().catch(() => {});
    }
  }, [isInterviewing, isTextOnly, isVideoOn, hasVideoTrack]);

  // Keep actual track enabled state synced with UI toggles
  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = isVideoOn;
      });
    }
  }, [isVideoOn]);

  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = isMicOn;
      });
    }
  }, [isMicOn]);

  // Elapsed timer during active session
  useEffect(() => {
    if (!isInterviewing) return;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isInterviewing]);

  // Smooth auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isAiThinking]);

  // Load bounded past interviews once per signed-in user
  const fetchPastInterviews = useCallback(async () => {
    if (!user) return;
    setHistoryLoading(true);
    const path = "interviews";
    try {
      const q = query(collection(db, path), where("userId", "==", user.uid), limit(20));
      const snap = await getDocs(q);
      const rows: PastInterviewRecord[] = snap.docs
        .map((d) => {
          const data = d.data() as {
            type?: string;
            score?: number;
            timestamp?: Timestamp;
            feedback?: FeedbackReport;
          };
          const tsMs =
            data.timestamp && typeof data.timestamp.toMillis === "function"
              ? data.timestamp.toMillis()
              : Date.now();
          const fb = data.feedback || {
            confidence: 0,
            clarity: 0,
            grammar: 0,
            technical: 0,
            suggestions: [],
          };
          return {
            id: d.id,
            type: typeof data.type === "string" ? data.type : "Technical Interview",
            score: typeof data.score === "number" ? Math.round(data.score) : 0,
            timestampMs: tsMs,
            feedback: {
              ...fb,
              suggestions: Array.isArray(fb.suggestions) ? fb.suggestions : [],
            },
          };
        })
        .sort((a, b) => b.timestampMs - a.timestampMs);
      setHistoryItems(rows);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Non-blocking: still allow interviewing even if history query fails
      }
    } finally {
      setHistoryLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchPastInterviews();
  }, [fetchPastInterviews]);

  const handleDeleteHistory = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingId(id);
    const path = `interviews/${id}`;
    try {
      await deleteDoc(doc(db, "interviews", id));
      setHistoryItems((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, path);
      } catch {
        setSessionError("Could not delete this interview record. Please try again.");
      }
    } finally {
      setDeletingId(null);
    }
  };

  const acquireMedia = async (): Promise<{ ok: boolean; status: MediaStatus; notice: string | null }> => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return {
        ok: false,
        status: "error",
        notice: "Camera and microphone are not supported in this browser. Switch to Text-Only mode to continue.",
      };
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      setHasVideoTrack(stream.getVideoTracks().length > 0);
      setHasAudioTrack(stream.getAudioTracks().length > 0);
      setIsVideoOn(stream.getVideoTracks().length > 0);
      setIsMicOn(stream.getAudioTracks().length > 0);
      return { ok: true, status: "ready", notice: null };
    } catch {
      // Fallback to audio-only
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = audioStream;
        setHasVideoTrack(false);
        setHasAudioTrack(audioStream.getAudioTracks().length > 0);
        setIsVideoOn(false);
        setIsMicOn(audioStream.getAudioTracks().length > 0);
        return {
          ok: true,
          status: "audio-only",
          notice: "Camera unavailable — continuing in Audio-Only mode with your microphone.",
        };
      } catch (audioErr: unknown) {
        const errObj = audioErr as { name?: string };
        let msg = "Camera and microphone permissions were denied or unavailable.";
        if (errObj?.name === "NotFoundError" || errObj?.name === "DevicesNotFoundError") {
          msg = "No camera or microphone was detected on this device.";
        } else if (errObj?.name === "NotAllowedError") {
          msg = "Permission denied. Allow Camera/Mic access in your browser site settings, or continue in Text-Only mode.";
        }
        return { ok: false, status: "error", notice: msg };
      }
    }
  };

  const fetchOpeningQuestion = async (track: InterviewTrack, role: string, level: DifficultyLevel, count: number) => {
    setIsAiThinking(true);
    setSessionError(null);
    try {
      const turn = await requestInterviewTurn({
        type: track,
        role,
        difficulty: level,
        history: [],
        questionNumber: 0,
        maxQuestions: count,
      });
      setMessages([{ role: "ai", text: turn.interviewerMessage }]);
      setQuestionNumber(1);
      setCurrentTopic(turn.questionTopic || track);
      setCurrentHint(turn.hint);
      setShowHint(false);
      setInterviewCompletePrompt(Boolean(turn.isComplete));
      speakMessage(turn.interviewerMessage);
    } catch (err) {
      const fallback = `Welcome! I'm your AI interviewer for this ${level} ${role} ${track}. Let's start with Question 1: tell me about a recent challenging problem you solved and the trade-offs you considered.`;
      setMessages([{ role: "ai", text: fallback }]);
      setQuestionNumber(1);
      setCurrentTopic(track);
      setSessionError(err instanceof Error ? `AI connection issue: ${err.message}. Using starter question.` : null);
    } finally {
      setIsAiThinking(false);
    }
  };

  const startInterview = async (track: InterviewTrack = selectedTrack, mode: "full" | "text" = "full") => {
    stopMediaStream();
    setSelectedTrack(track);
    setFeedback(null);
    setSaveWarning(null);
    setSessionError(null);
    setMediaNotice(null);
    setMessages([]);
    setDraftAnswer("");
    setQuestionNumber(0);
    setCurrentHint(undefined);
    setShowHint(false);
    setInterviewCompletePrompt(false);
    setElapsedSeconds(0);
    setShowTranscript(false);

    if (mode === "text") {
      setIsTextOnly(true);
      setMediaStatus("idle");
      setIsVideoOn(false);
      setIsMicOn(false);
      setIsInterviewing(true);
      await fetchOpeningQuestion(track, targetRole, difficulty, maxQuestions);
      return;
    }

    const mediaResult = await acquireMedia();
    if (!mediaResult.ok) {
      setMediaStatus("error");
      setMediaNotice(mediaResult.notice);
      return;
    }

    setIsTextOnly(false);
    setMediaStatus(mediaResult.status);
    setMediaNotice(mediaResult.notice);
    setIsInterviewing(true);
    await fetchOpeningQuestion(track, targetRole, difficulty, maxQuestions);
  };

  const switchToTextOnlyMidSession = () => {
    stopMediaStream();
    setIsTextOnly(true);
    setMediaStatus("idle");
    setMediaNotice(null);
    setIsVideoOn(false);
    setIsMicOn(false);
  };

  const retryMediaMidSession = async () => {
    stopMediaStream();
    const res = await acquireMedia();
    setMediaStatus(res.status);
    setMediaNotice(res.notice);
    if (res.ok) {
      setIsTextOnly(false);
    }
  };

  const handleToggleDictation = () => {
    if (isDictating) {
      stopDictation();
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSessionError("Voice dictation is not supported in this browser. You can type your answer instead.");
      return;
    }

    try {
      stopSpeechSynthesis();
      const recognition = new Ctor();
      recognition.lang = "en-US";
      recognition.continuous = true;
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          if (event.results[i].isFinal) {
            finalText += `${event.results[i][0].transcript} `;
          }
        }
        if (finalText.trim()) {
          setDraftAnswer((prev) => `${prev}${prev.trim() ? " " : ""}${finalText.trim()}`);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === "not-allowed") {
          setSessionError("Microphone permission denied for voice-to-text. Allow microphone access or type your reply.");
        } else if (event.error !== "no-speech" && event.error !== "aborted") {
          setSessionError(`Voice dictation paused (${event.error}).`);
        }
        setIsDictating(false);
      };

      recognition.onend = () => {
        setIsDictating(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsDictating(true);
      setSessionError(null);
    } catch {
      setSessionError("Could not start voice dictation. Please type your response.");
      setIsDictating(false);
    }
  };

  const handleSendAnswer = async () => {
    const trimmed = draftAnswer.trim();
    if (!trimmed || isAiThinking) return;

    stopDictation();
    stopSpeechSynthesis();
    setSessionError(null);

    const updatedHistory: InterviewChatMessageClient[] = [...messages, { role: "user", text: trimmed }];
    setMessages(updatedHistory);
    setDraftAnswer("");
    setShowHint(false);
    setIsAiThinking(true);

    try {
      const turn = await requestInterviewTurn({
        type: selectedTrack,
        role: targetRole,
        difficulty,
        history: updatedHistory,
        questionNumber,
        maxQuestions,
      });

      setMessages((prev) => [...prev, { role: "ai", text: turn.interviewerMessage }]);
      setCurrentTopic(turn.questionTopic || selectedTrack);
      setCurrentHint(turn.hint);
      if (turn.isComplete) {
        setInterviewCompletePrompt(true);
      } else {
        setQuestionNumber((q) => Math.min(maxQuestions, q + 1));
      }
      speakMessage(turn.interviewerMessage);
    } catch (err) {
      setSessionError(
        err instanceof Error
          ? `Could not get the next question: ${err.message}. You can retry or click End & Get Feedback.`
          : "Could not get the next question. Please try again."
      );
    } finally {
      setIsAiThinking(false);
    }
  };

  const handleCancelInterview = () => {
    stopMediaStream();
    setIsInterviewing(false);
    setIsAnalyzing(false);
    setSessionError(null);
    setMediaNotice(null);
    setMediaStatus("idle");
  };

  const handleEndAndEvaluate = async () => {
    const hasUserAnswer = messages.some((m) => m.role === "user");
    if (!hasUserAnswer) {
      setSessionError("Answer at least one question before generating feedback, or click Cancel Session.");
      return;
    }

    const transcriptSnapshot = [...messages];
    const durationSnapshot = elapsedSeconds;
    stopMediaStream();
    setIsInterviewing(false);
    setIsAnalyzing(true);
    setSessionError(null);
    setSaveWarning(null);

    try {
      const evaluation = await evaluateMockInterviewSession({
        type: selectedTrack,
        role: targetRole,
        difficulty,
        transcript: transcriptSnapshot,
      });

      const report: FeedbackReport = {
        confidence: evaluation.confidence,
        clarity: evaluation.clarity,
        grammar: evaluation.grammar,
        technical: evaluation.technical,
        overallSummary: evaluation.overallSummary,
        strengths: evaluation.strengths,
        suggestions: evaluation.suggestions,
        role: targetRole,
        difficulty,
        durationSeconds: durationSnapshot,
      };

      const overallScore = Math.round(
        (report.confidence + report.clarity + report.grammar + report.technical) / 4
      );

      if (user) {
        const path = "interviews";
        try {
          const ts = Timestamp.now();
          const docRef = await addDoc(collection(db, path), {
            userId: user.uid,
            type: selectedTrack,
            score: overallScore,
            feedback: report,
            timestamp: ts,
          });
          setHistoryItems((prev) => [
            {
              id: docRef.id,
              type: selectedTrack,
              score: overallScore,
              timestampMs: ts.toMillis(),
              feedback: report,
            },
            ...prev,
          ]);
        } catch (error) {
          try {
            handleFirestoreError(error, OperationType.CREATE, path);
          } catch {
            setSaveWarning("Your scorecard is ready below, though saving to your history failed.");
          }
        }
      }

      setFeedback(report);
    } catch (err) {
      // Return to active session with messages intact so the user never loses their answers!
      setIsInterviewing(true);
      setIsTextOnly(true);
      setSessionError(
        err instanceof Error
          ? `Could not analyze interview: ${err.message}. Your transcript is preserved — please try again.`
          : "Could not analyze interview. Please try again."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const overallScore = feedback
    ? Math.round((feedback.confidence + feedback.clarity + feedback.grammar + feedback.technical) / 4)
    : 0;

  return (
    <div className="p-8 space-y-8 ml-64 bg-zinc-950 min-h-screen">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">AI Mock Interview</h2>
          <p className="text-zinc-400 mt-1 text-sm">
            Practice realistic multi-turn interviews with voice or chat and get honest AI scoring.
          </p>
        </div>

        {!isInterviewing && !feedback && !isAnalyzing && (
          <button
            onClick={() => startInterview(selectedTrack, "text")}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-emerald-500 text-zinc-950 rounded-2xl font-bold hover:bg-emerald-400 transition-all shadow-[0_0_30px_rgba(16,185,129,0.25)] shrink-0"
          >
            <Play className="w-5 h-5" />
            Quick Start {selectedTrack.replace(" Interview", "")}
          </button>
        )}
      </div>

      {/* LOBBY / SETUP */}
      {!isInterviewing && !feedback && !isAnalyzing && (
        <div className="space-y-8">
          {mediaStatus === "error" && mediaNotice && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 bg-red-500/10 border border-red-500/20 rounded-3xl flex items-start gap-4"
            >
              <div className="p-2 bg-red-500/20 rounded-xl shrink-0">
                <AlertCircle className="w-6 h-6 text-red-400" />
              </div>
              <div className="space-y-3 flex-1">
                <div>
                  <h3 className="text-white font-bold">Camera / Microphone Unavailable</h3>
                  <p className="text-zinc-300 text-sm leading-relaxed mt-1">{mediaNotice}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => startInterview(selectedTrack, "full")}
                    className="px-4 py-2 bg-zinc-800 text-white text-xs font-bold rounded-xl hover:bg-zinc-700 transition-all flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retry Camera & Mic
                  </button>
                  <button
                    onClick={() => startInterview(selectedTrack, "text")}
                    className="px-4 py-2 bg-emerald-500 text-zinc-950 text-xs font-bold rounded-xl hover:bg-emerald-400 transition-all flex items-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Start {selectedTrack} in Text Mode
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Interview Customization Bar */}
          <div className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-3xl grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Target Role</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-white font-medium focus:outline-none focus:border-emerald-500"
              >
                {TARGET_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Experience Level</label>
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTY_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficulty(lvl)}
                    className={`py-3 rounded-xl text-xs font-bold border transition-all ${
                      difficulty === lvl
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Session Length</label>
              <div className="grid grid-cols-3 gap-2">
                {QUESTION_COUNTS.map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setMaxQuestions(cnt)}
                    className={`py-3 rounded-xl text-xs font-bold border transition-all ${
                      maxQuestions === cnt
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {cnt} Qs
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Track Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {INTERVIEW_TRACKS.map((track, i) => {
              const isSelected = selectedTrack === track.id;
              return (
                <motion.div
                  key={track.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  onClick={() => setSelectedTrack(track.id)}
                  className={`p-7 bg-zinc-900/50 border rounded-3xl transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? "border-emerald-500/60 bg-zinc-900/90 shadow-[0_0_30px_rgba(16,185,129,0.08)]"
                      : "border-zinc-800 hover:border-zinc-700"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className={`p-3 rounded-2xl ${track.bg}`}>
                        <track.icon className={`w-6 h-6 ${track.color}`} />
                      </div>
                      {isSelected && (
                        <span className="px-2.5 py-1 bg-emerald-500/15 text-emerald-400 text-[10px] font-bold uppercase tracking-wider rounded-lg border border-emerald-500/25">
                          Selected
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">{track.id}</h3>
                    <p className="text-zinc-400 text-sm leading-relaxed mb-6">{track.desc}</p>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        startInterview(track.id, "full");
                      }}
                      className="w-full py-3 bg-emerald-500 text-zinc-950 rounded-2xl font-bold hover:bg-emerald-400 transition-all text-sm flex items-center justify-center gap-2"
                    >
                      <Video className="w-4 h-4" />
                      Start Video & Voice
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        startInterview(track.id, "text");
                      }}
                      className="w-full py-3 bg-zinc-800 text-white rounded-2xl font-bold hover:bg-zinc-700 transition-all text-sm flex items-center justify-center gap-2"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Start Text-Only
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Past Interview History */}
          <div className="p-7 bg-zinc-900/50 border border-zinc-800 rounded-3xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
                <History className="w-5 h-5 text-emerald-400" />
                Recent Interview Sessions
              </h3>
              {historyLoading && <Loader2 className="w-4 h-4 text-zinc-400 animate-spin" />}
            </div>

            {historyItems.length === 0 ? (
              <p className="text-sm text-zinc-500">
                {historyLoading
                  ? "Loading your past interviews..."
                  : "Complete a mock interview to see your scores and AI feedback history here."}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {historyItems.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setFeedback(item.feedback);
                      setMessages([]);
                      setShowTranscript(false);
                      setSaveWarning(null);
                    }}
                    className="p-4 bg-zinc-950 border border-zinc-800 hover:border-emerald-500/40 rounded-2xl cursor-pointer transition-all flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate group-hover:text-emerald-400 transition-colors">
                        {item.type}
                      </p>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {item.feedback.role ? `${item.feedback.role} • ` : ""}
                        {new Date(item.timestampMs).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                          item.score >= 75
                            ? "bg-emerald-500/15 text-emerald-400"
                            : item.score >= 55
                            ? "bg-amber-500/15 text-amber-400"
                            : "bg-red-500/15 text-red-400"
                        }`}
                      >
                        {item.score}%
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteHistory(item.id, e)}
                        disabled={deletingId === item.id}
                        className="p-1.5 text-zinc-600 hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors"
                        aria-label="Delete interview record"
                      >
                        {deletingId === item.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE INTERVIEW STAGE */}
      {isInterviewing && (
        <div className="space-y-4">
          {sessionError && (
            <div className="p-4 bg-red-500/10 border border-red-500/25 rounded-2xl flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-sm text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{sessionError}</span>
              </div>
              <button
                onClick={() => setSessionError(null)}
                className="text-xs font-bold text-red-300 hover:text-white"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-[620px]">
            {/* Left Stage: Video / Avatar + Always-Visible Controls */}
            <div className="lg:col-span-2 flex flex-col gap-4">
              <div className="flex-1 min-h-[380px] bg-zinc-900 rounded-3xl border border-zinc-800 relative overflow-hidden shadow-2xl flex flex-col">
                <div className="flex-1 relative flex items-center justify-center">
                  {isTextOnly ? (
                    <div className="flex flex-col items-center justify-center text-center p-8 space-y-4">
                      <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-500/20 to-blue-500/20 border border-emerald-500/30 flex items-center justify-center">
                        <Bot className="w-12 h-12 text-emerald-400" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white">{selectedTrack}</h3>
                        <p className="text-zinc-400 text-sm mt-1">
                          {difficulty} {targetRole} • Text-Only Session
                        </p>
                      </div>
                      <p className="text-xs text-zinc-500 max-w-md leading-relaxed">
                        Type your responses in the interview chat on the right, or click the microphone icon inside the chat box to dictate your answer.
                      </p>
                    </div>
                  ) : isVideoOn && hasVideoTrack ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      muted
                      playsInline
                      className="w-full h-full object-cover scale-x-[-1]"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center p-8 space-y-3">
                      <div className="w-24 h-24 bg-zinc-950 rounded-full flex items-center justify-center border border-zinc-800">
                        <Mic className={`w-10 h-10 ${isMicOn ? "text-emerald-400" : "text-zinc-600"}`} />
                      </div>
                      <p className="text-white font-bold">
                        {mediaStatus === "audio-only" ? "Audio-Only Mode Active" : "Camera Paused"}
                      </p>
                      <p className="text-xs text-zinc-500 max-w-sm">
                        {isMicOn
                          ? "Microphone connected. Use Dictate in the chat panel to transcribe your spoken answers."
                          : "Your microphone is currently muted."}
                      </p>
                    </div>
                  )}

                  {/* Top Status Bar */}
                  <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="px-3.5 py-1.5 bg-zinc-950/85 backdrop-blur-md border border-red-500/30 rounded-full flex items-center gap-2">
                      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                      <span className="text-red-400 text-[11px] font-bold uppercase tracking-wider">Live</span>
                      <span className="text-zinc-500 text-xs">•</span>
                      <span className="text-zinc-200 text-xs font-mono flex items-center gap-1">
                        <Clock className="w-3 h-3 text-zinc-400" />
                        {formatTimer(elapsedSeconds)}
                      </span>
                    </div>

                    <div className="px-3.5 py-1.5 bg-zinc-950/85 backdrop-blur-md border border-zinc-700 rounded-full text-xs font-bold text-emerald-400">
                      Question {Math.min(questionNumber || 1, maxQuestions)} of {maxQuestions}
                    </div>
                  </div>

                  {/* Non-blocking Audio-Only Notice */}
                  {mediaStatus === "audio-only" && mediaNotice && !isTextOnly && (
                    <div className="absolute bottom-4 left-4 right-4 p-3 bg-amber-500/15 border border-amber-500/30 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200 backdrop-blur-md">
                      <span>{mediaNotice}</span>
                      <button
                        onClick={switchToTextOnlyMidSession}
                        className="font-bold underline hover:text-white"
                      >
                        Switch to Text-Only
                      </button>
                    </div>
                  )}

                  {/* Error Overlay if media fails mid-session */}
                  {mediaStatus === "error" && !isTextOnly && (
                    <div className="absolute inset-0 bg-zinc-950/95 flex items-center justify-center p-6 text-center">
                      <div className="max-w-md space-y-4">
                        <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
                        <h4 className="text-lg font-bold text-white">Camera/Mic Connection Lost</h4>
                        <p className="text-sm text-zinc-400">{mediaNotice}</p>
                        <div className="flex flex-wrap justify-center gap-3">
                          <button
                            onClick={retryMediaMidSession}
                            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold"
                          >
                            Retry Media
                          </button>
                          <button
                            onClick={switchToTextOnlyMidSession}
                            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 rounded-xl text-xs font-bold"
                          >
                            Continue Text-Only
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Always-visible Control Dock */}
                <div className="p-4 bg-zinc-950/90 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {!isTextOnly && (
                      <>
                        <button
                          type="button"
                          onClick={() => hasAudioTrack && setIsMicOn((v) => !v)}
                          disabled={!hasAudioTrack}
                          title={isMicOn ? "Mute microphone" : "Unmute microphone"}
                          className={`p-2.5 rounded-xl border transition-all disabled:opacity-40 ${
                            isMicOn
                              ? "bg-zinc-900 border-zinc-700 text-white hover:bg-zinc-800"
                              : "bg-red-500/15 border-red-500/30 text-red-400"
                          }`}
                        >
                          {isMicOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => hasVideoTrack && setIsVideoOn((v) => !v)}
                          disabled={!hasVideoTrack}
                          title={hasVideoTrack ? (isVideoOn ? "Turn off camera" : "Turn on camera") : "No camera track"}
                          className={`p-2.5 rounded-xl border transition-all disabled:opacity-40 ${
                            isVideoOn && hasVideoTrack
                              ? "bg-zinc-900 border-zinc-700 text-white hover:bg-zinc-800"
                              : "bg-zinc-900 border-zinc-800 text-zinc-500"
                          }`}
                        >
                          {isVideoOn && hasVideoTrack ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (ttsEnabled) stopSpeechSynthesis();
                        setTtsEnabled((v) => !v);
                      }}
                      title={ttsEnabled ? "Mute AI interviewer voice" : "Read AI questions aloud"}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                        ttsEnabled
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                          : "bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-white"
                      }`}
                    >
                      {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                      <span className="hidden sm:inline">{ttsEnabled ? "AI Voice On" : "AI Voice Off"}</span>
                    </button>

                    {currentHint && (
                      <button
                        type="button"
                        onClick={() => setShowHint((v) => !v)}
                        className="px-3 py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 text-xs font-bold flex items-center gap-1.5 hover:bg-amber-500/20 transition-all"
                      >
                        <Lightbulb className="w-4 h-4" />
                        <span className="hidden sm:inline">{showHint ? "Hide Hint" : "Hint"}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCancelInterview}
                      className="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 rounded-xl font-bold text-xs transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleEndAndEvaluate}
                      disabled={isAiThinking}
                      className="px-5 py-2.5 bg-red-500 hover:bg-red-400 text-white rounded-xl font-bold text-xs transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                      <StopCircle className="w-4 h-4" />
                      End & Get Feedback
                    </button>
                  </div>
                </div>
              </div>

              {/* Optional Hint Banner */}
              <AnimatePresence>
                {showHint && currentHint && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="p-4 bg-amber-500/10 border border-amber-500/25 rounded-2xl flex items-start gap-3"
                  >
                    <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-200 leading-relaxed">
                      <span className="font-bold uppercase tracking-wider mr-2">Coaching Hint:</span>
                      {currentHint}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right Panel: Interactive AI Interviewer Chat */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl flex flex-col overflow-hidden max-h-[680px]">
              <div className="p-4 border-b border-zinc-800 bg-zinc-900 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Bot className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 truncate">
                    {currentTopic || selectedTrack}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-zinc-500 shrink-0">
                  {difficulty}
                </span>
              </div>

              <div className="flex-1 p-5 space-y-4 overflow-y-auto">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[88%] p-3.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === "user"
                          ? "bg-emerald-500 text-zinc-950 font-medium"
                          : "bg-zinc-800 text-zinc-100 border border-zinc-700/60"
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}

                {isAiThinking && (
                  <div className="flex justify-start">
                    <div className="px-4 py-3 bg-zinc-800 border border-zinc-700/60 rounded-2xl flex items-center gap-2 text-xs text-zinc-400">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                      Interviewer is thinking...
                    </div>
                  </div>
                )}

                {interviewCompletePrompt && !isAiThinking && (
                  <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl text-xs text-emerald-300 space-y-2">
                    <p className="font-bold">All planned questions completed!</p>
                    <button
                      onClick={handleEndAndEvaluate}
                      className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold rounded-xl transition-all"
                    >
                      Generate My Scorecard
                    </button>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Wired Answer Composer */}
              <div className="p-4 bg-zinc-900 border-t border-zinc-800 space-y-2">
                <div className="flex items-end gap-2 p-2 bg-zinc-950 border border-zinc-800 focus-within:border-emerald-500/60 rounded-xl transition-all">
                  <textarea
                    rows={2}
                    value={draftAnswer}
                    onChange={(e) => setDraftAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendAnswer();
                      }
                    }}
                    placeholder={isDictating ? "Listening... speak your answer" : "Type your answer... (Enter to send)"}
                    disabled={isAiThinking}
                    className="flex-1 bg-transparent border-none outline-none text-sm text-zinc-100 placeholder:text-zinc-500 px-2 py-1 resize-none max-h-32"
                  />

                  <div className="flex items-center gap-1.5 pb-1 pr-1">
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={handleToggleDictation}
                        title={isDictating ? "Stop voice dictation" : "Speak your answer"}
                        className={`p-2 rounded-lg transition-all ${
                          isDictating
                            ? "bg-red-500 text-white animate-pulse"
                            : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                        }`}
                      >
                        {isDictating ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleSendAnswer}
                      disabled={!draftAnswer.trim() || isAiThinking}
                      aria-label="Send answer"
                      className="p-2 bg-emerald-500 text-zinc-950 rounded-lg hover:bg-emerald-400 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isAiThinking ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-zinc-500 px-1">
                  Shift+Enter for new line • Answer honestly for accurate AI feedback
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ANALYZING LOADER */}
      {isAnalyzing && (
        <div className="flex flex-col items-center justify-center py-24 space-y-6 bg-zinc-900/40 border border-zinc-800 rounded-3xl">
          <div className="w-20 h-20 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
          <div className="text-center space-y-1.5">
            <h3 className="text-2xl font-bold text-white">Scoring Your Interview...</h3>
            <p className="text-zinc-400 text-sm">
              Evaluating your actual answers for technical depth, clarity, confidence, and structure.
            </p>
          </div>
        </div>
      )}

      {/* FEEDBACK SCORECARD */}
      {feedback && !isAnalyzing && !isInterviewing && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-6"
        >
          {saveWarning && (
            <div className="p-4 bg-amber-500/10 border border-amber-500/25 rounded-2xl text-sm text-amber-200 flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{saveWarning}</span>
            </div>
          )}

          {/* Executive Summary Banner */}
          <div className="p-7 bg-zinc-900/60 border border-zinc-800 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 text-xs font-bold rounded-lg">
                  {selectedTrack}
                </span>
                {feedback.role && (
                  <span className="px-3 py-1 bg-zinc-800 text-zinc-300 text-xs font-bold rounded-lg">
                    {feedback.difficulty ? `${feedback.difficulty} ` : ""}
                    {feedback.role}
                  </span>
                )}
                {typeof feedback.durationSeconds === "number" && feedback.durationSeconds > 0 && (
                  <span className="text-xs text-zinc-500 font-mono">
                    Duration: {formatTimer(feedback.durationSeconds)}
                  </span>
                )}
              </div>
              <h3 className="text-2xl font-bold text-white">Interview Performance Report</h3>
              {feedback.overallSummary && (
                <p className="text-sm text-zinc-300 leading-relaxed">{feedback.overallSummary}</p>
              )}
            </div>

            <div className="px-7 py-5 bg-zinc-950 border border-zinc-800 rounded-2xl text-center shrink-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Overall Score</p>
              <p
                className={`text-4xl font-bold mt-1 ${
                  overallScore >= 75
                    ? "text-emerald-400"
                    : overallScore >= 55
                    ? "text-amber-400"
                    : "text-red-400"
                }`}
              >
                {overallScore}%
              </p>
            </div>
          </div>

          {/* 4 Metric Gauges */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { label: "Confidence", value: feedback.confidence, color: "text-emerald-400" },
              { label: "Clarity", value: feedback.clarity, color: "text-blue-400" },
              { label: "Grammar", value: feedback.grammar, color: "text-amber-400" },
              { label: "Technical", value: feedback.technical, color: "text-purple-400" },
            ].map((stat) => (
              <div key={stat.label} className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-3xl text-center space-y-4">
                <p className="text-zinc-400 text-xs font-bold uppercase tracking-wider">{stat.label}</p>
                <div className="relative w-24 h-24 mx-auto">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="48"
                      cy="48"
                      r="40"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="transparent"
                      className="text-zinc-800"
                    />
                    <motion.circle
                      initial={{ strokeDasharray: "0 251" }}
                      animate={{ strokeDasharray: `${(stat.value / 100) * 251} 251` }}
                      transition={{ duration: 1.0, ease: "easeOut" }}
                      cx="48"
                      cy="48"
                      r="40"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="transparent"
                      className={stat.color}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xl font-bold text-white">{stat.value}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Strengths & Suggestions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {feedback.strengths && feedback.strengths.length > 0 && (
              <div className="p-7 bg-zinc-900/50 border border-zinc-800 rounded-3xl space-y-4">
                <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  Key Strengths
                </h3>
                <div className="space-y-3">
                  {feedback.strengths.map((item, i) => (
                    <div key={i} className="p-4 bg-zinc-950 border border-zinc-800 rounded-2xl text-sm text-zinc-300 leading-relaxed">
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className={`p-7 bg-zinc-900/50 border border-zinc-800 rounded-3xl space-y-4 ${!feedback.strengths?.length ? "lg:col-span-2" : ""}`}>
              <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-amber-400" />
                Actionable Improvements
              </h3>
              <div className="space-y-3">
                {feedback.suggestions.map((s, i) => (
                  <div key={i} className="flex items-start gap-3 p-4 bg-zinc-950 border border-zinc-800 rounded-2xl">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-sm text-zinc-300 leading-relaxed">{s}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Collapsible Transcript */}
          {messages.length > 0 && (
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-3xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowTranscript((v) => !v)}
                className="w-full p-5 flex items-center justify-between text-left hover:bg-zinc-900 transition-colors"
              >
                <span className="font-bold text-white text-sm">
                  Review Session Transcript ({messages.length} messages)
                </span>
                {showTranscript ? (
                  <ChevronUp className="w-5 h-5 text-zinc-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-zinc-400" />
                )}
              </button>
              {showTranscript && (
                <div className="p-6 pt-0 space-y-3 border-t border-zinc-800/70 max-h-96 overflow-y-auto">
                  {messages.map((m, idx) => (
                    <div key={idx} className="pt-3 text-sm">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider ${
                          m.role === "ai" ? "text-emerald-400" : "text-blue-400"
                        }`}
                      >
                        {m.role === "ai" ? "Interviewer" : "You"}
                      </span>
                      <p className="text-zinc-300 mt-1 whitespace-pre-wrap leading-relaxed">{m.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={() => startInterview(selectedTrack, isTextOnly ? "text" : "full")}
              className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 rounded-2xl font-bold transition-all"
            >
              Practice Another {selectedTrack.replace(" Interview", "")} Interview
            </button>
            <button
              onClick={() => {
                setFeedback(null);
                setMessages([]);
                setSaveWarning(null);
              }}
              className="flex-1 py-4 bg-zinc-800 hover:bg-zinc-700 text-white rounded-2xl font-bold transition-all"
            >
              Back to Interview Setup
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
};
