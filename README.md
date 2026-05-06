# Cegid YET Onboarding

Next.js application for managing Cegid YET onboarding requests. Features an admin panel, a partner portal, and a 10-step async orchestration workflow.

## Stack

- **Framework**: Next.js 14 (App Router)
- **Database**: Vercel Postgres (backed by Neon)
- **Auth**: HTTP Basic Auth (admin) + HMAC-signed session cookies (partners)
- **Email**: Nodemailer (SMTP)
- **External API**: Cegid YET REST API

---

## Local development

### 1. Clone and install

```bash
git clone <your-repo-url>
cd cegid-yet-onboarding
npm install
```

### 2. Set up environment variables

```bash
cp .env.local.example .env.local
```

Fill in `.env.local` with your values. For local development you can point `POSTGRES_URL` at any accessible Postgres instance (e.g. a local Docker container or the connection string from the Vercel dashboard).

### 3. Initialize the database schema

```bash
npm run db:migrate
```

This is safe to run multiple times (uses `CREATE TABLE IF NOT EXISTS`).

### 4. Start the dev server

```bash
npm run dev
```

The app is available at http://localhost:3000.

---

## Deploying to Vercel — step by step

### Step 1: Create the GitHub repository

1. Go to https://github.com/new
2. Create a **private** repository named `cegid-yet-onboarding`
3. Do **not** initialize it with a README (the repo already has one)

### Step 2: Connect the local repo and push

Run the following commands in the project directory (replace `<your-github-username>`):

```bash
git remote add origin https://github.com/<your-github-username>/cegid-yet-onboarding.git
git branch -M main
git push -u origin main
```

### Step 3: Import the project in Vercel

1. Go to https://vercel.com/new
2. Click **"Import Git Repository"**
3. Select the `cegid-yet-onboarding` repository you just pushed
4. Leave the **Framework Preset** as **Next.js** and click **Deploy**
   - The first deploy will fail because the environment variables are not set yet — that is expected

### Step 4: Create the Postgres database

1. In the Vercel dashboard, open your project and go to the **Storage** tab
2. Click **"Create Database"** → choose **Postgres** (powered by Neon)
3. Select the free **Hobby** tier and a region close to your users
4. Click **Create & Connect** — Vercel will automatically inject `POSTGRES_URL` (and related variables) into your project's environment

### Step 5: Configure environment variables

Go to your project **Settings → Environment Variables** and add the following (for **Production**, **Preview**, and **Development** as needed):

| Variable | Description |
|---|---|
| `POSTGRES_URL` | Already injected by Vercel Postgres — no action needed |
| `ADMIN_USER` | Username for the admin panel (HTTP Basic Auth) |
| `ADMIN_PASSWORD` | Password for the admin panel |
| `SESSION_SECRET` | Random 64-char hex string — run `openssl rand -hex 32` |
| `CEGID_CLIENT_ID` | Your Cegid API client ID |
| `CEGID_CLIENT_SECRET` | Your Cegid API client secret |
| `EMAIL_FROM` | Sender address for all emails |
| `EMAIL_SMTP_HOST` | SMTP server hostname |
| `EMAIL_SMTP_PORT` | SMTP port (usually 587 or 465) |
| `EMAIL_SMTP_USER` | SMTP username |
| `EMAIL_SMTP_PASS` | SMTP password |
| `SUPPORT_EMAIL` | Email that receives new-request notifications |
| `INTERNAL_SECRET` | Random secret for the internal orchestration endpoint — run `openssl rand -hex 32` |
| `NEXT_PUBLIC_BASE_URL` | Your production URL, e.g. `https://cegid-yet-onboarding.vercel.app` |

### Step 6: Initialize the database schema

Once `POSTGRES_URL` is set, run the migration from your local machine:

```bash
# Pull the production environment variables to your local .env.local
npx vercel env pull .env.local

# Run the migration against the production database
npm run db:migrate
```

Alternatively, you can run the migration from a Vercel deployment by temporarily exposing it as an API route, but running it locally is simpler and safer.

### Step 7: Trigger a new deployment

After adding all environment variables, go to the Vercel dashboard → **Deployments** → click **Redeploy** on the latest deployment (or push any commit to `main`).

Your app is now live.

---

## Project structure

```
src/
├── app/
│   ├── admin/          # Admin panel (HTTP Basic Auth protected)
│   ├── portal/         # Partner portal (session cookie protected)
│   ├── form/           # Public onboarding form
│   └── api/            # API routes
├── lib/
│   ├── db/             # Postgres queries (index, schema, queries)
│   ├── cegid/          # Cegid API client and orchestrator
│   ├── email/          # Nodemailer email service and templates
│   ├── session.ts      # HMAC-signed session tokens
│   └── validation.ts   # Zod schemas
├── components/
└── middleware.ts       # Admin Basic Auth guard
scripts/
└── migrate.ts          # One-time schema initialisation script
```

## Available npm scripts

| Script | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run db:migrate` | Initialize / migrate the database schema |
