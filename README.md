# Email Scanner AI Product Agent

Startup-ready SaaS app that connects to Gmail, summarizes inbox mail with AI, ranks a priority inbox, provides a modern React dashboard, persists data in a relational schema, and enables paid subscriptions with Stripe.

## Included Features

- Gmail OAuth login (Google OAuth2)
- AI email summarization + priority scoring (OpenAI with deterministic fallback)
- Priority inbox API + dashboard view
- Full React dashboard for sync, filtering, and re-analysis
- Database schema and persistence with Prisma
- Stripe subscriptions (checkout + billing portal + webhook handling)

## Tech Stack

- **Backend:** Node.js, Express, TypeScript, Prisma, Google APIs, OpenAI, Stripe
- **Frontend:** React + Vite + TypeScript
- **Database:** SQLite (default), Prisma schema can be adapted to Postgres/MySQL
- **Auth:** Session cookie with signed JWT after Gmail OAuth

## Project Structure

```text
.
├── client/                 # React dashboard
├── server/                 # Express API + Prisma + services
├── package.json            # workspace orchestration
└── README.md
```

## Local Setup

### 1) Install dependencies

```bash
npm install
```

### 2) Configure environment files

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Set the required values in `server/.env`:

- `JWT_SECRET`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI` (must match Google Cloud OAuth config)
- Optional but recommended:
  - `OPENAI_API_KEY`
  - `STRIPE_SECRET_KEY`
  - `STRIPE_PRICE_ID`
  - `STRIPE_WEBHOOK_SECRET`

### 3) Initialize database

```bash
npm run db:generate
DATABASE_URL=file:./prisma/dev.db npm run db:push
```

### 4) Run development servers

```bash
npm run dev
```

- Backend: `http://localhost:8080`
- Frontend: `http://localhost:5173`

## Gmail OAuth Setup (Google Cloud)

1. Create OAuth Client ID credentials.
2. Add authorized redirect URI:
   - `http://localhost:8080/api/auth/google/callback`
3. Enable Gmail API.
4. Use scopes:
   - `openid`
   - `profile`
   - `email`
   - `https://www.googleapis.com/auth/gmail.readonly`

## Stripe Setup

1. Create a recurring Stripe Price.
2. Set:
   - `STRIPE_SECRET_KEY`
   - `STRIPE_PRICE_ID`
3. Forward webhook events to:
   - `POST /api/webhooks/stripe`
4. Set webhook secret in:
   - `STRIPE_WEBHOOK_SECRET`

Recommended Stripe events:

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

## API Endpoints

### Auth

- `GET /api/auth/google` - Start Gmail OAuth
- `GET /api/auth/google/callback` - OAuth callback
- `POST /api/auth/demo` - Seed demo user/inbox and login instantly
- `GET /api/auth/me` - Current session user
- `POST /api/auth/logout` - Logout

### Email Intelligence

- `POST /api/emails/sync` - Pull Gmail inbox, persist, and analyze
- `GET /api/emails` - List inbox (optional priority filter)
- `GET /api/emails/priority` - Priority-ranked inbox
- `POST /api/emails/:emailId/analyze` - Re-run AI analysis for one email

### Billing

- `GET /api/billing/subscription` - Current subscription state
- `POST /api/billing/checkout` - Create Stripe Checkout session
- `POST /api/billing/portal` - Open Stripe Billing Portal
- `POST /api/webhooks/stripe` - Stripe webhook receiver

## Database Schema Overview

Defined in `server/prisma/schema.prisma`:

- `User` - identity, Gmail tokens, profile
- `Email` - normalized Gmail messages
- `EmailAnalysis` - AI summary + priority labels/scores
- `Subscription` - Stripe customer + subscription state
- `BillingEvent` - webhook event log/idempotency

## Production Notes

- Replace SQLite with managed Postgres for scale.
- Encrypt token fields at rest (KMS or application-layer crypto).
- Move from simple JWT cookie session to rotating session store for enterprise-grade security.
- Add background queues (e.g., BullMQ) for large inbox sync workloads.
- Add rate limiting, audit logging, and full RBAC for multi-user teams.