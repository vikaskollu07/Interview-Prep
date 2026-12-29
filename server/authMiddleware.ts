import type { Request, Response, NextFunction } from "express";
import { adminAuth } from "./firebaseAdmin.ts";

export interface AuthenticatedRequest extends Request {
  firebaseUid?: string;
  firebaseEmail?: string;
}

export async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({ error: "Missing authentication token." });
      return;
    }

    const token = authHeader.slice(7);
    const decodedToken = await adminAuth.verifyIdToken(token);

    req.firebaseUid = decodedToken.uid;
    req.firebaseEmail = decodedToken.email;

    next();
  } catch (error) {
    console.error("Firebase token verification failed:", error);
    res.status(401).json({ error: "Invalid or expired authentication token." });
  }
}
