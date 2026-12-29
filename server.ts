import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import {
  generateInterviewQuestion,
  getInterviewFeedback,
  conductMockInterviewTurn,
  evaluateMockInterview,
  solveDoubt,
  solveDoubtStream,
  reviewCode,
  generateMarketingContent,
  generateAnimeStoryboard,
  generateProfessionalAdCampaign,
  generateJobPrepGuide,
} from "./server/gemini.ts";
import { executeCodingSubmission } from "./server/codeRunner.ts";
import { getLiveJobs } from "./server/jobMarket.ts";
import { pool } from "./server/db.ts";
import {
  requireFirebaseAuth,
  type AuthenticatedRequest,
} from "./server/authMiddleware.ts";
import type { JobCategory, JobSortOption, WorkModeFilter } from "./shared/jobMarketTypes.ts";
import { postgresRouter } from "./server/postgresRoutes.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getErrorDetails(error: unknown): { status: number; message: string } {
  if (error instanceof Error) {
    const maybeStatus = (error as { status?: unknown }).status;
    const status = typeof maybeStatus === "number" && maybeStatus >= 400 && maybeStatus < 600 ? maybeStatus : 500;
    return { status, message: error.message || "Internal server error" };
  }
  return { status: 500, message: "Internal server error" };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use("/api", postgresRouter);

// PostgreSQL connection health check
app.get("/api/db/health", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT current_database() AS database, NOW() AS time"
    );
    res.json({
      status: "connected",
      database: result.rows[0].database,
      time: result.rows[0].time,
    });
  } catch (error) {
    console.error("PostgreSQL connection failed:", error);
    res.status(503).json({
      status: "disconnected",
      error: "Database connection failed",
    });
  }
});


  // PostgreSQL Doubt Solver APIs

  // Get the signed-in user's doubt history
  app.get(
    "/api/doubts",
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const firebaseUid = req.firebaseUid;

        if (!firebaseUid) {
          res.status(401).json({ error: "Unauthorized" });
          return;
        }

        const result = await pool.query(
          `SELECT d.id, d.question, d.answer, d.created_at
           FROM doubts d
           INNER JOIN users u ON u.id = d.user_id
           WHERE u.firebase_uid = $1
           ORDER BY d.created_at ASC
           LIMIT 200`,
          [firebaseUid]
        );

        res.json({ doubts: result.rows });
      } catch (error) {
        console.error("Error fetching doubts:", error);
        res.status(500).json({ error: "Failed to fetch doubt history." });
      }
    }
  );

  // Save a question and its AI answer
  app.post(
    "/api/doubts",
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const firebaseUid = req.firebaseUid;
        const email = req.firebaseEmail ?? null;
        const { question, answer } = req.body ?? {};

        if (!firebaseUid) {
          res.status(401).json({ error: "Unauthorized" });
          return;
        }

        if (
          typeof question !== "string" ||
          typeof answer !== "string" ||
          !question.trim() ||
          !answer.trim()
        ) {
          res.status(400).json({
            error: "Question and answer are required.",
          });
          return;
        }

        if (question.length > 2000 || answer.length > 100000) {
          res.status(413).json({ error: "Message is too large." });
          return;
        }

        const result = await pool.query(
          `WITH app_user AS (
             INSERT INTO users (firebase_uid, email)
             VALUES ($1, $2)
             ON CONFLICT (firebase_uid)
             DO UPDATE SET
               email = EXCLUDED.email,
               updated_at = NOW()
             RETURNING id
           )
           INSERT INTO doubts (user_id, question, answer)
           SELECT id, $3, $4
           FROM app_user
           RETURNING id, question, answer, created_at`,
          [firebaseUid, email, question.trim(), answer.trim()]
        );

        res.status(201).json({ doubt: result.rows[0] });
      } catch (error) {
        console.error("Error saving doubt:", error);
        res.status(500).json({ error: "Failed to save doubt." });
      }
    }
  );

  // Delete the signed-in user's doubt history
  app.delete(
    "/api/doubts",
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const firebaseUid = req.firebaseUid;

        if (!firebaseUid) {
          res.status(401).json({ error: "Unauthorized" });
          return;
        }

        await pool.query(
          `DELETE FROM doubts d
           USING users u
           WHERE d.user_id = u.id
           AND u.firebase_uid = $1`,
          [firebaseUid]
        );

        res.json({ success: true });
      } catch (error) {
        console.error("Error deleting doubts:", error);
        res.status(500).json({ error: "Failed to clear doubt history." });
      }
    }
  );

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/gemini/interview-question", async (req, res) => {
    try {
      const { role, topic } = req.body ?? {};
      if (typeof role !== "string" || typeof topic !== "string" || !role.trim() || !topic.trim()) {
        res.status(400).json({ error: "Both 'role' and 'topic' must be non-empty strings." });
        return;
      }
      const text = await generateInterviewQuestion(role, topic);
      res.json({ text });
    } catch (error) {
      const { status, message } = getErrorDetails(error);
      console.error("Error in /api/gemini/interview-question:", error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/gemini/interview-feedback", async (req, res) => {
    try {
      const { question, answer } = req.body ?? {};
      if (typeof question !== "string" || typeof answer !== "string" || !question.trim() || !answer.trim()) {
        res.status(400).json({ error: "Both 'question' and 'answer' must be non-empty strings." });
        return;
      }
      const feedback = await getInterviewFeedback(question, answer);
      res.json({ feedback });
    } catch (error) {
      const { status, message } = getErrorDetails(error);
      console.error("Error in /api/gemini/interview-feedback:", error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/gemini/interview-turn", async (req, res) => {
    try {
      const { type, role, difficulty, history, questionNumber, maxQuestions } = req.body ?? {};
      const cleanType = typeof type === "string" && type.trim() ? type.trim().slice(0, 60) : "Technical Interview";
      const cleanRole = typeof role === "string" && role.trim() ? role.trim().slice(0, 80) : "Software Engineer";
      const cleanDifficulty =
        difficulty === "Junior" || difficulty === "Mid-Level" || difficulty === "Senior"
          ? difficulty
          : "Mid-Level";
      const cleanMax =
        typeof maxQuestions === "number" && Number.isFinite(maxQuestions)
          ? Math.max(2, Math.min(10, Math.round(maxQuestions)))
          : 5;
      const cleanQuestionNum =
        typeof questionNumber === "number" && Number.isFinite(questionNumber)
          ? Math.max(0, Math.min(cleanMax, Math.round(questionNumber)))
          : 0;

      const cleanHistory = Array.isArray(history)
        ? history
            .filter(
              (m): m is { role: "user" | "ai"; text: string } =>
                Boolean(m) &&
                (m.role === "user" || m.role === "ai") &&
                typeof m.text === "string" &&
                m.text.trim().length > 0
            )
            .slice(-18)
            .map((m) => ({ role: m.role, text: m.text.trim().slice(0, 3000) }))
        : [];

      const turn = await conductMockInterviewTurn({
        type: cleanType,
        role: cleanRole,
        difficulty: cleanDifficulty,
        history: cleanHistory,
        questionNumber: cleanQuestionNum,
        maxQuestions: cleanMax,
      });

      res.json({ turn });
    } catch (error) {
      const { status, message } = getErrorDetails(error);
      console.error("Error in /api/gemini/interview-turn:", error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/gemini/interview-evaluate", async (req, res) => {
    try {
      const { type, role, difficulty, transcript } = req.body ?? {};
      const cleanType = typeof type === "string" && type.trim() ? type.trim().slice(0, 60) : "Technical Interview";
      const cleanRole = typeof role === "string" && role.trim() ? role.trim().slice(0, 80) : "Software Engineer";
      const cleanDifficulty =
        difficulty === "Junior" || difficulty === "Mid-Level" || difficulty === "Senior"
          ? difficulty
          : "Mid-Level";

      const cleanTranscript = Array.isArray(transcript)
        ? transcript
            .filter(
              (m): m is { role: "user" | "ai"; text: string } =>
                Boolean(m) &&
                (m.role === "user" || m.role === "ai") &&
                typeof m.text === "string" &&
                m.text.trim().length > 0
            )
            .slice(-24)
            .map((m) => ({ role: m.role, text: m.text.trim().slice(0, 3000) }))
        : [];

      const hasUserAnswer = cleanTranscript.some((m) => m.role === "user");
      if (!hasUserAnswer) {
        res.status(400).json({ error: "Please answer at least one question before requesting feedback." });
        return;
      }

      const evaluation = await evaluateMockInterview({
        type: cleanType,
        role: cleanRole,
        difficulty: cleanDifficulty,
        transcript: cleanTranscript,
      });

      res.json({ evaluation });
    } catch (error) {
      const { status, message } = getErrorDetails(error);
      console.error("Error in /api/gemini/interview-evaluate:", error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/gemini/solve-doubt", async (req, res) => {
    try {
      const { doubt, context, topic, codeSnippet, history, mode } = req.body ?? {};
      if (typeof doubt !== "string" || !doubt.trim()) {
        res.status(400).json({ error: "'doubt' must be a non-empty string." });
        return;
      }
      if (context !== undefined && typeof context !== "string") {
        res.status(400).json({ error: "'context' must be a string when provided." });
        return;
      }
      const cleanHistory = Array.isArray(history)
        ? history
            .filter(
              (item): item is { role: "user" | "ai"; text: string } =>
                item &&
                (item.role === "user" || item.role === "ai") &&
                typeof item.text === "string" &&
                item.text.trim().length > 0
            )
            .slice(-8)
        : undefined;

      const text = await solveDoubt(doubt, {
        context,
        topic: typeof topic === "string" ? topic.trim() : undefined,
        codeSnippet: typeof codeSnippet === "string" ? codeSnippet : undefined,
        history: cleanHistory,
        mode: mode === "fast" ? "fast" : "deep",
      });
      res.json({ text });
    } catch (error) {
      const { status, message } = getErrorDetails(error);
      console.error("Error in /api/gemini/solve-doubt:", error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/gemini/solve-doubt/stream", async (req, res) => {
    const { doubt, context, topic, codeSnippet, history, mode } = req.body ?? {};
    if (typeof doubt !== "string" || !doubt.trim()) {
      res.status(400).json({ error: "'doubt' must be a non-empty string." });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const cleanHistory = Array.isArray(history)
      ? history
          .filter(
            (item): item is { role: "user" | "ai"; text: string } =>
              item &&
              (item.role === "user" || item.role === "ai") &&
              typeof item.text === "string" &&
              item.text.trim().length > 0
          )
          .slice(-8)
      : undefined;

    try {
      for await (const delta of solveDoubtStream(doubt, {
        context: typeof context === "string" ? context : undefined,
        topic: typeof topic === "string" ? topic.trim() : undefined,
        codeSnippet: typeof codeSnippet === "string" ? codeSnippet : undefined,
        history: cleanHistory,
        mode: mode === "fast" ? "fast" : "deep",
      })) {
        res.write(`data: ${JSON.stringify({ delta })}\n\n`);
      }
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      const { message } = getErrorDetails(error);
      console.error("Error in /api/gemini/solve-doubt/stream:", error);
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.end();
    }
  });

  app.post("/api/gemini/review-code", async (req, res) => {
    try {
      const { code, problem } = req.body ?? {};
      if (typeof code !== "string" || typeof problem !== "string" || !code.trim() || !problem.trim()) {
        res.status(400).json({ error: "Both 'code' and 'problem' must be non-empty strings." });
        return;
      }
      const text = await reviewCode(code, problem);
      res.json({ text });
    } catch (error) {
      const { status, message } = getErrorDetails(error);
      console.error("Error in /api/gemini/review-code:", error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/gemini/generate-content", async (req, res) => {
    try {
      const { brandName, topic, format, tone, audience } = req.body ?? {};
      if (typeof topic !== "string" || !topic.trim()) {
        res.status(400).json({ error: "'topic' must be a non-empty string." });
        return;
      }
      const text = await generateMarketingContent({
        brandName: typeof brandName === "string" && brandName.trim() ? brandName.trim() : "BrandFlow",
        topic: topic.trim(),
        format: typeof format === "string" && format.trim() ? format.trim() : "Social Post",
        tone: typeof tone === "string" && tone.trim() ? tone.trim() : "Energetic",
        audience: typeof audience === "string" && audience.trim() ? audience.trim() : "Tech founders & creators",
      });
      res.json({ text });
    } catch (error) {
      const { status, message } = getErrorDetails(error);
      console.error("Error in /api/gemini/generate-content:", error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/gemini/generate-anime-script", async (req, res) => {
    try {
      const { brandName, content, tone, animeTheme, ctaLabel } = req.body ?? {};
      if (typeof content !== "string" || !content.trim()) {
        res.status(400).json({ error: "'content' must be a non-empty string." });
        return;
      }
      const storyboard = await generateAnimeStoryboard({
        brandName: typeof brandName === "string" && brandName.trim() ? brandName.trim() : "CopyPulse AI",
        content: content.trim(),
        tone: typeof tone === "string" && tone.trim() ? tone.trim() : "Energetic",
        animeTheme: typeof animeTheme === "string" && animeTheme.trim() ? animeTheme.trim() : "Cyberpunk Neo-Tokyo",
        ctaLabel: typeof ctaLabel === "string" && ctaLabel.trim() ? ctaLabel.trim() : undefined,
      });
      res.json({ storyboard });
    } catch (error) {
      const { status, message } = getErrorDetails(error);
      console.error("Error in /api/gemini/generate-anime-script:", error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/gemini/generate-ad-campaign", async (req, res) => {
    try {
      const {
        brandName,
        industry,
        productOffer,
        keyBenefit,
        audience,
        framework,
        tone,
        cta,
        animeTheme,
      } = req.body ?? {};

      if (typeof productOffer !== "string" || !productOffer.trim()) {
        res.status(400).json({ error: "'productOffer' must be a non-empty string." });
        return;
      }

      const campaign = await generateProfessionalAdCampaign({
        brandName: typeof brandName === "string" && brandName.trim() ? brandName.trim() : "BrandFlow",
        industry: typeof industry === "string" && industry.trim() ? industry.trim() : "Technology",
        productOffer: productOffer.trim(),
        keyBenefit:
          typeof keyBenefit === "string" && keyBenefit.trim()
            ? keyBenefit.trim()
            : "Measurable speed and ROI",
        audience:
          typeof audience === "string" && audience.trim()
            ? audience.trim()
            : "Growth-focused decision makers",
        framework: typeof framework === "string" && framework.trim() ? framework.trim() : "AIDA",
        tone: typeof tone === "string" && tone.trim() ? tone.trim() : "Bold & Disruptive",
        cta: typeof cta === "string" && cta.trim() ? cta.trim() : "Get Started Today",
        animeTheme:
          typeof animeTheme === "string" && animeTheme.trim()
            ? animeTheme.trim()
            : "Cyberpunk Neo-Tokyo",
      });

      res.json({ campaign });
    } catch (error) {
      const { status, message } = getErrorDetails(error);
      console.error("Error in /api/gemini/generate-ad-campaign:", error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/code/execute", async (req, res) => {
    try {
      const { problemId, language, code, mode } = req.body ?? {};
      if (typeof problemId !== "string" || !problemId.trim()) {
        res.status(400).json({ error: "'problemId' must be a non-empty string." });
        return;
      }
      if (language !== "python" && language !== "javascript" && language !== "typescript" && language !== "java") {
        res.status(400).json({ error: "'language' must be python, javascript, typescript, or java." });
        return;
      }
      if (typeof code !== "string" || !code.trim()) {
        res.status(400).json({ error: "Please write some code before running." });
        return;
      }
      if (code.length > 25000) {
        res.status(400).json({ error: "Code submission exceeds maximum 25,000 character limit." });
        return;
      }
      const normalizedMode = mode === "submit" ? "submit" : "run";
      const execution = await executeCodingSubmission({
        problemId: problemId.trim(),
        language,
        code,
        mode: normalizedMode,
      });
      res.json(execution);
    } catch (error) {
      const { status, message } = getErrorDetails(error);
      console.error("Error in /api/code/execute:", error);
      res.status(status).json({ error: message });
    }
  });

  app.get("/api/jobs", async (req, res) => {
    try {
      const allowedCategories = new Set<JobCategory>([
        "All",
        "Software Engineering",
        "AI & Data",
        "Frontend & UI",
        "Backend & Cloud",
        "Product & Design",
        "Security & QA",
        "Other",
      ]);

      const rawQ = typeof req.query.q === "string" ? req.query.q.slice(0, 80) : "";
      const rawCat = typeof req.query.category === "string" ? req.query.category : "All";
      const category = allowedCategories.has(rawCat as JobCategory) ? (rawCat as JobCategory) : "All";

      const rawWork = typeof req.query.workMode === "string" ? req.query.workMode : "all";
      const workMode: WorkModeFilter =
        rawWork === "remote" || rawWork === "onsite" ? rawWork : "all";

      const rawJobType = typeof req.query.jobType === "string" ? req.query.jobType.slice(0, 24) : "All";
      const salaryOnly = req.query.salaryOnly === "1" || req.query.salaryOnly === "true";
      const sort: JobSortOption = req.query.sort === "salary" ? "salary" : "newest";
      const refresh = req.query.refresh === "1" || req.query.refresh === "true";

      const result = await getLiveJobs({
        q: rawQ,
        category,
        workMode,
        jobType: rawJobType,
        salaryOnly,
        sort,
        refresh,
      });

      res.json(result);
    } catch (error) {
      const { status, message } = getErrorDetails(error);
      console.error("Error in /api/jobs:", error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/gemini/job-prep", async (req, res) => {
    try {
      const { title, company, skills, excerpt } = req.body ?? {};
      if (typeof title !== "string" || !title.trim() || typeof company !== "string" || !company.trim()) {
        res.status(400).json({ error: "Both 'title' and 'company' must be non-empty strings." });
        return;
      }

      const cleanSkills = Array.isArray(skills)
        ? skills.filter((s): s is string => typeof s === "string").slice(0, 10)
        : [];
      const cleanExcerpt = typeof excerpt === "string" ? excerpt.slice(0, 800) : "";

      const prep = await generateJobPrepGuide({
        title: title.trim().slice(0, 140),
        company: company.trim().slice(0, 100),
        skills: cleanSkills,
        excerpt: cleanExcerpt,
      });
      res.json({ prep });
    } catch (error) {
      const { status, message } = getErrorDetails(error);
      console.error("Error in /api/gemini/job-prep:", error);
      res.status(status).json({ error: message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
