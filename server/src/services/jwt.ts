import jwt from "jsonwebtoken";
import type { User } from "@prisma/client";
import { env } from "../config/env.js";

export type SessionPayload = {
  userId: string;
  email: string;
};

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export function signSessionToken(user: User): string {
  const payload: SessionPayload = {
    userId: user.id,
    email: user.email,
  };

  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: SESSION_TTL_SECONDS });
}

export function verifySessionToken(token: string): SessionPayload {
  return jwt.verify(token, env.JWT_SECRET) as SessionPayload;
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: SESSION_TTL_SECONDS * 1000,
};

