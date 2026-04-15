import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth } from "../middleware/requireAuth.js";
import {
  analyzeSingleEmail,
  listEmails,
  listPriorityInbox,
  syncEmails,
} from "../controllers/email.controller.js";

const emailRouter = Router();

emailRouter.use(requireAuth);
emailRouter.post("/sync", asyncHandler(syncEmails));
emailRouter.get("/", asyncHandler(listEmails));
emailRouter.get("/priority", asyncHandler(listPriorityInbox));
emailRouter.post("/:emailId/analyze", asyncHandler(analyzeSingleEmail));

export { emailRouter };
