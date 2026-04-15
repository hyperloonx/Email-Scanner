# MailMind Deployment Guide

This guide covers everything you need to deploy MailMind from a development setup to production.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Google OAuth Setup](#google-oauth-setup)
3. [OpenAI API Setup](#openai-api-setup)
4. [Stripe Payments Setup](#stripe-payments-setup)
5. [Local Development](#local-development)
6. [Docker Deployment](#docker-deployment)
7. [Production Deployment — Railway](#production-deployment--railway)
8. [Production Deployment — Render](#production-deployment--render)
9. [Production Deployment — VPS (Ubuntu)](#production-deployment--vps-ubuntu)
10. [Environment Variables Reference](#environment-variables-reference)

---

## Prerequisites

- **Node.js** 20+ — [nodejs.org](https://nodejs.org)
- **PostgreSQL** 14+ — [postgresql.org](https://postgresql.org) (or managed DB)
- **Google Cloud Project** — [console.cloud.google.com](https://console.cloud.google.com)
- **OpenAI Account** — [platform.openai.com](https://platform.openai.com)
- **Stripe Account** — [dashboard.stripe.com](https://dashboard.stripe.com)
- **Git** and basic terminal knowledge

---

## Google OAuth Setup

### Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Click **New Project**, give it a name (e.g., "MailMind")
3. Select the project

### Step 2: Enable the Gmail API

1. Navigate to **APIs & Services → Library**
2. Search for **Gmail API** and click **Enable**
3. Also enable **Google+ API** (for user info)

### Step 3: Configure OAuth Consent Screen

1. Go to **APIs & Services → OAuth consent screen**
2. Choose **External** (or Internal for GSuite users)
3. Fill in:
   - **App name**: MailMind
   - **User support email**: your email
   - **Developer contact email**: your email
4. Click **Save and Continue**
5. On the **Scopes** screen, click **Add or Remove Scopes** and add:
   - `https://www.googleapis.com/auth/gmail.readonly`
   - `https://www.googleapis.com/auth/userinfo.email`
   - `https://www.googleapis.com/auth/userinfo.profile`
6. Add test users (your Gmail address) while in testing mode
7. Complete the setup

### Step 4: Create OAuth 2.0 Credentials

1. Go to **APIs & Services → Credentials**
2. Click **Create Credentials → OAuth 2.0 Client IDs**
3. Application type: **Web application**
4. Name: "MailMind Web"
5. Add **Authorized redirect URIs**:
   - Development: `http://localhost:3001/api/auth/google/callback`
   - Production: `https://yourdomain.com/api/auth/google/callback`
6. Click **Create** and copy the **Client ID** and **Client Secret**

### Step 5: Update Environment Variables

```env
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3001/api/auth/google/callback
```

---

## OpenAI API Setup

1. Go to [platform.openai.com](https://platform.openai.com)
2. Create an account / log in
3. Navigate to **API keys → Create new secret key**
4. Copy the key (you won't see it again)
5. Set usage limits to avoid unexpected charges

```env
OPENAI_API_KEY=sk-proj-your-api-key
OPENAI_MODEL=gpt-4o-mini
```

> **Cost estimate**: With `gpt-4o-mini`, analyzing 1,000 emails costs approximately $0.10–0.20.

---

## Stripe Payments Setup

### Step 1: Create Stripe Account & Products

1. Go to [dashboard.stripe.com](https://dashboard.stripe.com)
2. Switch to **Test mode** for development
3. Navigate to **Products → Add product**

**Create "MailMind Pro" product:**
- Name: MailMind Pro
- Add two prices:
  - Monthly: $9.99/month → note the price ID (e.g., `price_xxx`)
  - Yearly: $89.99/year → note the price ID (e.g., `price_yyy`)

### Step 2: Configure Webhook

1. Go to **Developers → Webhooks → Add endpoint**
2. Endpoint URL: `https://yourdomain.com/api/payments/webhook`
3. Select events:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
4. Copy the **Signing secret** (starts with `whsec_`)

### Step 3: Configure Customer Portal

1. Go to **Settings → Billing → Customer portal**
2. Enable **Customer portal**
3. Configure which features customers can manage

### Step 4: Update Environment Variables

```env
STRIPE_SECRET_KEY=sk_test_your-secret-key
STRIPE_PUBLISHABLE_KEY=pk_test_your-publishable-key
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret
STRIPE_PRICE_PRO_MONTHLY=price_your-monthly-id
STRIPE_PRICE_PRO_YEARLY=price_your-yearly-id
```

---

## Local Development

### 1. Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment

```bash
cp backend/.env.example backend/.env
# Edit backend/.env with all your credentials
```

### 3. Start PostgreSQL

```bash
# Using Docker:
docker run -d \
  --name mailmind-postgres \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=email_scanner \
  -p 5432:5432 \
  postgres:16-alpine

# Or install locally and create a database:
createdb email_scanner
```

### 4. Run Database Migrations

```bash
cd backend
npx prisma migrate dev --name init
npx prisma generate
```

### 5. Start Development Servers

```bash
# Terminal 1 - Backend (port 3001)
cd backend
npm run dev

# Terminal 2 - Frontend (port 3000)
cd frontend
npm run dev
```

### 6. Test Stripe Webhooks Locally

Install the Stripe CLI:
```bash
# macOS
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks to local server
stripe listen --forward-to localhost:3001/api/payments/webhook
```

Open [http://localhost:3000](http://localhost:3000) and sign in with Gmail.

---

## Docker Deployment

### 1. Configure Environment

```bash
cp backend/.env.example backend/.env
# Fill in all production values
```

### 2. Build and Start

```bash
docker-compose up -d --build
```

### 3. Run Migrations

```bash
docker-compose exec backend npx prisma migrate deploy
```

### 4. Check Logs

```bash
docker-compose logs -f backend
docker-compose logs -f frontend
```

The app will be available at:
- Frontend: [http://localhost:3000](http://localhost:3000)
- Backend API: [http://localhost:3001](http://localhost:3001)

---

## Production Deployment — Railway

[Railway](https://railway.app) is the easiest deployment option.

### Step 1: Create Railway Project

1. Sign up at [railway.app](https://railway.app)
2. Click **New Project → Deploy from GitHub repo**
3. Select `hyperloonx/Email-Scanner`

### Step 2: Add PostgreSQL

1. In your Railway project, click **New → Database → PostgreSQL**
2. Railway will automatically inject `DATABASE_URL`

### Step 3: Configure Backend Service

1. In Railway settings for the backend service:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install && npm run build && npx prisma generate`
   - **Start Command**: `npx prisma migrate deploy && npm start`
2. Add all environment variables from `backend/.env.example`
3. Set `DATABASE_URL` to the Railway PostgreSQL connection string
4. Set `NODE_ENV=production`
5. Note the generated URL (e.g., `https://mailmind-backend.up.railway.app`)

### Step 4: Configure Frontend Service

1. Add another service with **Root Directory**: `frontend`
2. Add environment variable:
   - `VITE_API_URL=https://mailmind-backend.up.railway.app`
3. **Build Command**: `npm install && npm run build`
4. **Start Command**: `npx serve dist -p $PORT`

### Step 5: Update Google OAuth

Add your Railway backend URL to Google OAuth authorized redirect URIs:
```
https://mailmind-backend.up.railway.app/api/auth/google/callback
```

Update in your `.env`:
```env
GOOGLE_REDIRECT_URI=https://mailmind-backend.up.railway.app/api/auth/google/callback
FRONTEND_URL=https://mailmind-frontend.up.railway.app
```

---

## Production Deployment — Render

### Backend (Web Service)

1. Go to [render.com](https://render.com) → **New → Web Service**
2. Connect your GitHub repo
3. Settings:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install && npm run build && npx prisma generate`
   - **Start Command**: `npx prisma migrate deploy && npm start`
   - **Environment**: Node
4. Add a **PostgreSQL** database in Render
5. Set all environment variables

### Frontend (Static Site)

1. **New → Static Site**
2. **Root Directory**: `frontend`
3. **Build Command**: `npm install && npm run build`
4. **Publish Directory**: `dist`
5. Add rewrite rule: `/*` → `/index.html` (for SPA routing)

---

## Production Deployment — VPS (Ubuntu)

### Server Requirements

- Ubuntu 22.04 LTS
- 2GB RAM minimum
- Nginx
- Node.js 20
- PostgreSQL 16
- SSL certificate (Let's Encrypt)

### Step 1: Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Install Nginx
sudo apt install -y nginx

# Install PM2 (process manager)
sudo npm install -g pm2
```

### Step 2: Create Database

```bash
sudo -u postgres psql
CREATE DATABASE email_scanner;
CREATE USER mailmind WITH ENCRYPTED PASSWORD 'strong-password';
GRANT ALL PRIVILEGES ON DATABASE email_scanner TO mailmind;
\q
```

### Step 3: Deploy Application

```bash
# Clone repository
git clone https://github.com/hyperloonx/Email-Scanner /var/www/mailmind
cd /var/www/mailmind

# Install and build backend
cd backend
npm install
npm run build
npx prisma generate
npx prisma migrate deploy

# Copy and edit environment
cp .env.example .env
nano .env  # Fill in all values
```

### Step 4: PM2 Process Manager

```bash
# Start backend with PM2
pm2 start dist/index.js --name mailmind-backend
pm2 save
pm2 startup
```

### Step 5: Build Frontend

```bash
cd /var/www/mailmind/frontend
npm install
npm run build
# Dist files will be served by Nginx
```

### Step 6: Nginx Configuration

Create `/etc/nginx/sites-available/mailmind`:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Frontend
    root /var/www/mailmind/frontend/dist;
    index index.html;

    # SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Proxy API to backend
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/mailmind /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### Step 7: SSL with Let's Encrypt

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
sudo systemctl reload nginx
```

---

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: 3001) |
| `NODE_ENV` | Yes | `development` or `production` |
| `SESSION_SECRET` | Yes | Random string for session encryption |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth Client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth Client Secret |
| `GOOGLE_REDIRECT_URI` | Yes | OAuth callback URL |
| `OPENAI_API_KEY` | Yes | OpenAI API key |
| `OPENAI_MODEL` | No | OpenAI model (default: gpt-4o-mini) |
| `STRIPE_SECRET_KEY` | Yes | Stripe secret key (sk_...) |
| `STRIPE_PUBLISHABLE_KEY` | Yes | Stripe publishable key (pk_...) |
| `STRIPE_WEBHOOK_SECRET` | Yes | Stripe webhook signing secret |
| `STRIPE_PRICE_PRO_MONTHLY` | Yes | Stripe price ID for monthly plan |
| `STRIPE_PRICE_PRO_YEARLY` | Yes | Stripe price ID for yearly plan |
| `FRONTEND_URL` | Yes | Frontend URL for CORS & redirects |

---

## Security Checklist

Before going to production:

- [ ] Use a strong random `SESSION_SECRET` (at least 64 characters)
- [ ] Set `NODE_ENV=production`
- [ ] Enable HTTPS (SSL certificate)
- [ ] Set `cookie.secure=true` (handled automatically when NODE_ENV=production)
- [ ] Rotate API keys if they've been exposed
- [ ] Enable Stripe webhook signature verification (already built-in)
- [ ] Add rate limiting (consider `express-rate-limit`)
- [ ] Review Google OAuth consent screen for production use
- [ ] Keep dependencies updated (`npm audit`)
- [ ] Set up database backups

---

## Troubleshooting

### "redirect_uri_mismatch" error
The Google redirect URI in your `.env` must exactly match what you configured in Google Cloud Console.

### Database connection errors
Check that PostgreSQL is running and `DATABASE_URL` is correct. Test with:
```bash
psql $DATABASE_URL -c "SELECT 1"
```

### OpenAI errors
Verify your API key has sufficient credits and the model name is correct.

### Stripe webhook errors
Make sure the webhook secret matches and the endpoint is publicly accessible. Use `stripe listen` for local testing.

### Session not persisting
In production, ensure `SESSION_SECRET` is set and cookies are configured for your domain.
