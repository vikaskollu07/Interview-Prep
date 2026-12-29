import { Router } from "express";
import { pool } from "./db.ts";
import {
  requireFirebaseAuth,
  type AuthenticatedRequest,
} from "./authMiddleware.ts";

export const postgresRouter = Router();

async function ensureUser(firebaseUid: string, email?: string | null) {
  const result = await pool.query(
    `INSERT INTO users (firebase_uid, email)
     VALUES ($1, $2)
     ON CONFLICT (firebase_uid)
     DO UPDATE SET
       email = COALESCE(EXCLUDED.email, users.email),
       updated_at = NOW()
     RETURNING id`,
    [firebaseUid, email ?? null]
  );

  return result.rows[0].id;
}

// COURSE PROGRESS: retrieve the signed-in user's courses
postgresRouter.get(
  "/progress",
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const result = await pool.query(
        `SELECT cp.course_id, cp.completed_modules, cp.status,
                cp.last_accessed
         FROM course_progress cp
         JOIN users u ON u.id = cp.user_id
         WHERE u.firebase_uid = $1
         ORDER BY cp.last_accessed DESC`,
        [req.firebaseUid]
      );

      res.json({
        progress: result.rows.map((row) => ({
          userId: req.firebaseUid,
          courseId: row.course_id,
          completedModules: row.completed_modules,
          status: row.status,
          lastAccessed: row.last_accessed,
        })),
      });
    } catch (error) {
      console.error("Fetch course progress failed:", error);
      res.status(500).json({ error: "Failed to fetch course progress." });
    }
  }
);

// COURSE PROGRESS: create or update one course
postgresRouter.put(
  "/progress/:courseId",
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const { courseId } = req.params;
      const { completedModules, status } = req.body ?? {};

      if (
        !courseId ||
        !Array.isArray(completedModules) ||
        !completedModules.every((item: unknown) => typeof item === "string") ||
        !["in-progress", "completed"].includes(status)
      ) {
        res.status(400).json({ error: "Invalid course progress data." });
        return;
      }

      const userId = await ensureUser(req.firebaseUid!, req.firebaseEmail);

      const result = await pool.query(
        `INSERT INTO course_progress
           (user_id, course_id, completed_modules, status, last_accessed)
         VALUES ($1, $2, $3::jsonb, $4, NOW())
         ON CONFLICT (user_id, course_id)
         DO UPDATE SET
           completed_modules = EXCLUDED.completed_modules,
           status = EXCLUDED.status,
           last_accessed = NOW()
         RETURNING course_id, completed_modules, status, last_accessed`,
        [userId, courseId, JSON.stringify(completedModules), status]
      );

      res.json({
        progress: {
          userId: req.firebaseUid,
          courseId: result.rows[0].course_id,
          completedModules: result.rows[0].completed_modules,
          status: result.rows[0].status,
          lastAccessed: result.rows[0].last_accessed,
        },
      });
    } catch (error) {
      console.error("Save course progress failed:", error);
      res.status(500).json({ error: "Failed to save course progress." });
    }
  }
);

// MOCK INTERVIEWS: retrieve the signed-in user's history
postgresRouter.get(
  "/interviews",
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const result = await pool.query(
        `SELECT i.id::text AS id, i.type, i.score, i.feedback,
                (EXTRACT(EPOCH FROM i.created_at) * 1000)::bigint AS timestamp_ms
         FROM interviews i
         JOIN users u ON u.id = i.user_id
         WHERE u.firebase_uid = $1
         ORDER BY i.created_at DESC
         LIMIT 100`,
        [req.firebaseUid]
      );

      res.json({
        interviews: result.rows.map((row) => ({
          id: row.id,
          type: row.type,
          score: row.score,
          feedback: row.feedback,
          timestampMs: Number(row.timestamp_ms),
        })),
      });
    } catch (error) {
      console.error("Fetch interviews failed:", error);
      res.status(500).json({ error: "Failed to fetch interview history." });
    }
  }
);

// MOCK INTERVIEWS: save a scorecard
postgresRouter.post(
  "/interviews",
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const { type, score, feedback } = req.body ?? {};

      if (
        typeof type !== "string" ||
        !type.trim() ||
        typeof score !== "number" ||
        !Number.isFinite(score) ||
        !feedback ||
        typeof feedback !== "object" ||
        Array.isArray(feedback)
      ) {
        res.status(400).json({ error: "Invalid interview scorecard." });
        return;
      }

      const userId = await ensureUser(req.firebaseUid!, req.firebaseEmail);

      const result = await pool.query(
        `INSERT INTO interviews (user_id, type, score, feedback)
         VALUES ($1, $2, $3, $4::jsonb)
         RETURNING id::text AS id, type, score, feedback,
           (EXTRACT(EPOCH FROM created_at) * 1000)::bigint AS timestamp_ms`,
        [userId, type.trim(), Math.round(score), JSON.stringify(feedback)]
      );

      const row = result.rows[0];

      res.status(201).json({
        interview: {
          id: row.id,
          type: row.type,
          score: row.score,
          feedback: row.feedback,
          timestampMs: Number(row.timestamp_ms),
        },
      });
    } catch (error) {
      console.error("Save interview failed:", error);
      res.status(500).json({ error: "Failed to save interview." });
    }
  }
);

// MOCK INTERVIEWS: delete only the signed-in user's record
postgresRouter.delete(
  "/interviews/:id",
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const result = await pool.query(
        `DELETE FROM interviews i
         USING users u
         WHERE i.user_id = u.id
           AND u.firebase_uid = $1
           AND i.id = $2
         RETURNING i.id`,
        [req.firebaseUid, req.params.id]
      );

      if (result.rowCount === 0) {
        res.status(404).json({ error: "Interview record not found." });
        return;
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Delete interview failed:", error);
      res.status(500).json({ error: "Failed to delete interview." });
    }
  }
);
