import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { optionalAuth, requireAuth } from "../middleware/requireAuth.js";
import {
  getCurrentUser,
  googleOAuthCallback,
  logout,
  startGoogleAuth,
} from "../controllers/auth.controller.js";

const authRouter = Router();

authRouter.get("/google", startGoogleAuth);
authRouter.get("/google/callback", asyncHandler(googleOAuthCallback));
authRouter.get("/me", requireAuth, asyncHandler(getCurrentUser));
authRouter.post("/logout", requireAuth, logout);

export { authRouter };
