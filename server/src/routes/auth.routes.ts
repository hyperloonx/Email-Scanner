import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { optionalAuth, requireAuth } from "../middleware/requireAuth.js";
import {
  getCurrentUser,
  googleOAuthCallback,
  loginAsDemoUser,
  logout,
  startGoogleAuth,
} from "../controllers/auth.controller.js";

const authRouter = Router();

authRouter.get("/google", startGoogleAuth);
authRouter.get("/google/callback", asyncHandler(googleOAuthCallback));
authRouter.post("/demo", asyncHandler(loginAsDemoUser));
authRouter.get("/me", requireAuth, asyncHandler(getCurrentUser));
authRouter.post("/logout", requireAuth, logout);

export { authRouter };
