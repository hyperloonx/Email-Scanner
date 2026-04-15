import type { Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import {
  createBillingPortalSession,
  createCheckoutSession,
  isStripeConfigured,
  processStripeWebhook,
} from "../services/stripe.js";

function getOriginForBilling(req: Request): string {
  const origin = req.headers.origin;
  if (typeof origin === "string" && origin.length) {
    return origin;
  }
  return env.CLIENT_URL;
}

export async function createStripeCheckout(req: Request, res: Response) {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  if (!isStripeConfigured()) {
    res.status(400).json({
      error: "Stripe is not configured. Add STRIPE_SECRET_KEY and STRIPE_PRICE_ID.",
    });
    return;
  }

  const origin = getOriginForBilling(req);
  const successUrl = `${origin}/dashboard?billing=success`;
  const cancelUrl = `${origin}/dashboard?billing=cancel`;
  const session = await createCheckoutSession({
    userId: req.user.id,
    userEmail: req.user.email,
    successUrl,
    cancelUrl,
  });

  res.json({
    checkoutUrl: session.url,
    sessionId: session.id,
  });
}

export async function createStripeBillingPortal(req: Request, res: Response) {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  if (!isStripeConfigured()) {
    res.status(400).json({
      error: "Stripe is not configured. Add STRIPE_SECRET_KEY and STRIPE_PRICE_ID.",
    });
    return;
  }

  const returnUrl =
    env.STRIPE_BILLING_PORTAL_RETURN_URL ?? `${getOriginForBilling(req)}/dashboard`;
  const session = await createBillingPortalSession({
    userId: req.user.id,
    returnUrl,
  });

  res.json({
    portalUrl: session.url,
  });
}

export async function getSubscriptionStatus(req: Request, res: Response) {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const subscription = await prisma.subscription.findUnique({
    where: { userId: req.user.id },
  });

  res.json({
    subscription: subscription
      ? {
          status: subscription.status,
          currentPeriodEnd: subscription.currentPeriodEnd,
          priceId: subscription.priceId,
          stripeCustomerId: subscription.stripeCustomerId,
          stripeSubscriptionId: subscription.stripeSubscriptionId,
        }
      : {
          status: "INACTIVE",
          currentPeriodEnd: null,
          priceId: null,
          stripeCustomerId: null,
          stripeSubscriptionId: null,
        },
  });
}

export async function handleStripeWebhook(req: Request, res: Response) {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    res.status(400).json({ error: "Stripe webhook secret is not configured." });
    return;
  }

  const signature = req.headers["stripe-signature"];
  if (typeof signature !== "string" || !signature.length) {
    res.status(400).json({ error: "Missing stripe-signature header." });
    return;
  }

  const rawBody = req.body;
  if (!Buffer.isBuffer(rawBody)) {
    res.status(400).json({
      error:
        "Invalid webhook payload. Ensure the route uses express.raw({ type: 'application/json' }).",
    });
    return;
  }

  try {
    const event = await processStripeWebhook(rawBody, signature);
    res.json({
      received: true,
      eventId: event.id,
      eventType: event.type,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Stripe webhook failure";
    res.status(400).json({ error: message });
  }
}
