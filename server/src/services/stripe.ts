import Stripe from "stripe";
import { SubscriptionStatus } from "@prisma/client";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";

const stripeClient = env.STRIPE_SECRET_KEY
  ? new Stripe(env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-08-27.basil",
    })
  : null;

export function isStripeConfigured() {
  return Boolean(stripeClient && env.STRIPE_PRICE_ID);
}

function mapStripeStatus(status?: string): SubscriptionStatus {
  switch (status) {
    case "active":
      return SubscriptionStatus.ACTIVE;
    case "trialing":
      return SubscriptionStatus.TRIALING;
    case "past_due":
    case "unpaid":
      return SubscriptionStatus.PAST_DUE;
    case "canceled":
      return SubscriptionStatus.CANCELED;
    default:
      return SubscriptionStatus.INACTIVE;
  }
}

export async function createCheckoutSession(options: {
  userId: string;
  userEmail: string;
  successUrl: string;
  cancelUrl: string;
}) {
  if (!stripeClient || !env.STRIPE_PRICE_ID) {
    throw new Error("Stripe is not configured");
  }

  const existingSubscription = await prisma.subscription.findUnique({
    where: { userId: options.userId },
  });

  const customerId =
    existingSubscription?.stripeCustomerId ??
    (
      await stripeClient.customers.create({
        email: options.userEmail,
        metadata: { userId: options.userId },
      })
    ).id;

  if (!existingSubscription) {
    await prisma.subscription.create({
      data: {
        userId: options.userId,
        stripeCustomerId: customerId,
        status: SubscriptionStatus.INACTIVE,
      },
    });
  }

  const session = await stripeClient.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [
      {
        price: env.STRIPE_PRICE_ID,
        quantity: 1,
      },
    ],
    success_url: options.successUrl,
    cancel_url: options.cancelUrl,
    client_reference_id: options.userId,
    metadata: {
      userId: options.userId,
    },
  });

  return session;
}

export async function createBillingPortalSession(options: { userId: string; returnUrl: string }) {
  if (!stripeClient) {
    throw new Error("Stripe is not configured");
  }

  const subscription = await prisma.subscription.findUnique({
    where: { userId: options.userId },
  });

  if (!subscription) {
    throw new Error("Subscription not found for user");
  }

  return stripeClient.billingPortal.sessions.create({
    customer: subscription.stripeCustomerId,
    return_url: options.returnUrl,
  });
}

async function upsertSubscriptionFromStripe(stripeSubscription: Stripe.Subscription) {
  const customerId =
    typeof stripeSubscription.customer === "string"
      ? stripeSubscription.customer
      : stripeSubscription.customer.id;

  const existing = await prisma.subscription.findUnique({
    where: { stripeCustomerId: customerId },
  });

  if (!existing) {
    return;
  }

  const periodEndUnix = stripeSubscription.items.data[0]?.current_period_end;
  const periodEnd = periodEndUnix ? new Date(periodEndUnix * 1000) : null;

  await prisma.subscription.update({
    where: { id: existing.id },
    data: {
      stripeSubscriptionId: stripeSubscription.id,
      status: mapStripeStatus(stripeSubscription.status),
      priceId: stripeSubscription.items.data[0]?.price.id ?? null,
      currentPeriodEnd: periodEnd,
    },
  });
}

export async function processStripeWebhook(rawBody: Buffer, signature: string) {
  if (!stripeClient || !env.STRIPE_WEBHOOK_SECRET) {
    throw new Error("Stripe webhook is not configured");
  }

  const event = stripeClient.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);

  const eventExists = await prisma.billingEvent.findUnique({
    where: { eventId: event.id },
  });
  if (eventExists) {
    return event;
  }

  let userIdFromMetadata: string | undefined;
  if ("metadata" in event.data.object && event.data.object.metadata?.userId) {
    userIdFromMetadata = event.data.object.metadata.userId;
  }

  await prisma.billingEvent.create({
    data: {
      eventId: event.id,
      eventType: event.type,
      payload: JSON.stringify(event.data.object),
      userId: userIdFromMetadata,
    },
  });

  if (
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    await upsertSubscriptionFromStripe(event.data.object as Stripe.Subscription);
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.userId;
    const customerId =
      typeof session.customer === "string" ? session.customer : session.customer?.id ?? "";
    const subscriptionId =
      typeof session.subscription === "string"
        ? session.subscription
        : session.subscription?.id ?? null;

    if (userId && customerId) {
      await prisma.subscription.upsert({
        where: { userId },
        update: {
          stripeCustomerId: customerId,
          stripeSubscriptionId: subscriptionId,
          status: SubscriptionStatus.ACTIVE,
        },
        create: {
          userId,
          stripeCustomerId: customerId,
          stripeSubscriptionId: subscriptionId,
          status: SubscriptionStatus.ACTIVE,
        },
      });
    }
  }

  return event;
}
