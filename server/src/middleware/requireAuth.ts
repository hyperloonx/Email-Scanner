import type { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { verifySessionToken } from "../services/jwt.js";

const SESSION_COOKIE = "session_token";

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) {
    next();
    return;
  }

  try {
    const payload = verifySessionToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });
    if (user) {
      req.user = user;
    }
  } catch {
    // Invalid session cookie should be ignored and treated as logged out.
  }

  next();
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  await optionalAuth(req, res, () => undefined);
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

export const sessionCookieName = SESSION_COOKIE;
