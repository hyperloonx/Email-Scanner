# MailMind — AI Email Scanner

> An AI-powered Gmail email scanner with priority inbox, summaries, action items, and Stripe subscription billing.

## ✨ Features

| Feature | Free | Pro |
|---------|------|-----|
| Gmail OAuth Login | ✅ | ✅ |
| AI Email Summarization | ✅ (basic) | ✅ (advanced) |
| Priority Inbox | Top 10 | Unlimited |
| Action Item Extraction | ❌ | ✅ |
| Email Categories | ❌ | ✅ |
| Scan Frequency | 1/day | Every 15 min |
| Emails Per Scan | 50 | Unlimited |
| Stripe Billing | — | ✅ |

## 🏗️ Architecture

```
Email-Scanner/
├── backend/          # Node.js + Express + TypeScript API
│   ├── src/
│   │   ├── config/   # Environment & database config
│   │   ├── controllers/  # Route handlers
│   │   ├── middleware/   # Auth middleware
│   │   ├── routes/       # Express routers
│   │   └── services/     # Gmail, OpenAI, Stripe, scan logic
│   └── prisma/       # Database schema & migrations
├── frontend/         # React + TypeScript + Tailwind CSS
│   └── src/
│       ├── components/  # Reusable UI components
│       ├── hooks/       # React Query hooks
│       ├── pages/       # Page components
│       ├── services/    # API client
│       └── types/       # TypeScript types
├── docker-compose.yml
└── DEPLOYMENT.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- PostgreSQL 14+
- Google Cloud Console project
- OpenAI API key
- Stripe account

### 1. Clone & Install

```bash
git clone https://github.com/hyperloonx/Email-Scanner
cd Email-Scanner
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment

```bash
cp backend/.env.example backend/.env
# Edit backend/.env with your credentials
```

### 3. Set Up Database

```bash
cd backend
npx prisma migrate dev --name init
npx prisma generate
```

### 4. Start Development Servers

```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 📖 Full Setup Guide

See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete deployment instructions including:
- Google OAuth setup
- OpenAI API configuration
- Stripe payments setup
- Docker deployment
- Production deployment on Railway/Render/VPS

## 🛠️ Tech Stack

**Backend:**
- Node.js + Express + TypeScript
- PostgreSQL + Prisma ORM
- Google Gmail API (OAuth 2.0)
- OpenAI GPT-4o mini
- Stripe Payments
- Express Session

**Frontend:**
- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS
- React Query (data fetching)
- React Router v6
- Recharts (data visualization)
- Lucide React (icons)

## 📊 Database Schema

See `backend/prisma/schema.prisma` for the full schema including:
- `users` — OAuth, subscription, settings
- `emails` — Gmail messages + AI analysis
- `scan_jobs` — Scan history & status
- `label_filters` — Custom filter rules

## 💳 Pricing

- **Free** — $0/mo · 50 emails/scan · 1/day
- **Pro** — $9.99/mo · Unlimited · Every 15 min
- **Pro Annual** — $89.99/yr · 2 months free

## 📄 License

MIT