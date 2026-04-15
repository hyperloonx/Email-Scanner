import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { config } from '../config';
import {
  createCheckoutSession,
  createPortalSession,
  handleWebhookEvent,
} from '../services/stripeService';
import { prisma } from '../config/database';

export async function getPlans(_req: Request, res: Response) {
  res.json({
    plans: [
      {
        id: 'free',
        name: 'Free',
        price: 0,
        interval: null,
        features: [
          'Scan up to 50 emails',
          'Basic AI summaries',
          'Priority inbox (top 10)',
          '1 scan per day',
        ],
      },
      {
        id: 'pro_monthly',
        name: 'Pro',
        price: 9.99,
        interval: 'month',
        priceId: config.stripe.prices.proMonthly,
        features: [
          'Unlimited email scans',
          'Advanced AI analysis',
          'Full priority inbox',
          'Action item extraction',
          'Email categories & keywords',
          'Scan every 15 minutes',
          'Priority support',
        ],
      },
      {
        id: 'pro_yearly',
        name: 'Pro (Annual)',
        price: 89.99,
        interval: 'year',
        priceId: config.stripe.prices.proYearly,
        features: [
          'Everything in Pro',
          '2 months free',
          'Early access to new features',
        ],
      },
    ],
  });
}

export async function createCheckout(req: AuthRequest, res: Response) {
  try {
    const { priceId } = req.body;
    if (!priceId) return res.status(400).json({ error: 'priceId is required' });

    const successUrl = `${config.frontendUrl}/dashboard?subscription=success`;
    const cancelUrl = `${config.frontendUrl}/pricing`;

    const url = await createCheckoutSession(req.userId!, priceId, successUrl, cancelUrl);
    res.json({ url });
  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
}

export async function createPortal(req: AuthRequest, res: Response) {
  try {
    const returnUrl = `${config.frontendUrl}/dashboard`;
    const url = await createPortalSession(req.userId!, returnUrl);
    res.json({ url });
  } catch (error) {
    console.error('Portal error:', error);
    res.status(500).json({ error: 'Failed to create portal session' });
  }
}

export async function stripeWebhook(req: Request, res: Response) {
  const signature = req.headers['stripe-signature'] as string;

  if (!signature) {
    return res.status(400).json({ error: 'Missing stripe-signature header' });
  }

  try {
    await handleWebhookEvent(req.body as Buffer, signature);
    res.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(400).json({ error: String(error) });
  }
}

export async function getSubscription(req: AuthRequest, res: Response) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId! },
      select: {
        subscriptionStatus: true,
        subscriptionPlan: true,
        subscriptionEnd: true,
        stripeCustomerId: true,
      },
    });

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch subscription' });
  }
}
