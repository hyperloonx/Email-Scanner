import { Router } from "express";
import express from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth } from "../middleware/requireAuth.js";
import {
  createStripeBillingPortal,
  createStripeCheckout,
  getSubscriptionStatus,
  handleStripeWebhook,
} from "../controllers/billing.controller.js";

const billingRouter = Router();

billingRouter.use(requireAuth);
billingRouter.get("/subscription", asyncHandler(getSubscriptionStatus));
billingRouter.post("/checkout", asyncHandler(createStripeCheckout));
billingRouter.post("/portal", asyncHandler(createStripeBillingPortal));

const webhookRouter = Router();
webhookRouter.post(
  "/stripe",
  express.raw({ type: "application/json" }),
  asyncHandler(handleStripeWebhook)
);

export { billingRouter, webhookRouter };
