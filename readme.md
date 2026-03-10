# Society Reporting App

A cross-platform (web + mobile) financial management and accounting system for corporate housing societies. Built with SvelteKit, Node.js/Fastify, PostgreSQL, and Google Drive.

---

## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Architecture](#architecture)
5. [Prerequisites](#prerequisites)
6. [Getting Started](#getting-started)
7. [Environment Variables](#environment-variables)
8. [Google Cloud Setup](#google-cloud-setup)
9. [Database Setup](#database-setup)
10. [Creating the First Admin User](#creating-the-first-admin-user)
11. [Local Development — Test Accounts](#local-development--test-accounts)
12. [Running Locally](#running-locally)
13. [Mobile Development (Capacitor)](#mobile-development-capacitor)
14. [Project Structure](#project-structure)
15. [API Documentation](#api-documentation)
16. [Testing](#testing)
17. [Deployment](#deployment)
18. [Google Account Integration](#google-account-integration)
19. [Documentation](#documentation)
20. [Contributing](#contributing)
21. [License](#license)

---

## Overview

The Society Reporting App helps corporate housing societies manage their finances with structured, auditable records. Society administrators record income and expenses, generate financial reports, and store documents securely in the society's own Google Drive. Members and auditors get transparent read-only access to financial data based on their roles.

### Key Highlights

- **Google Sign-In** for production users — no separate password management
- **Password login** for local test accounts — one pre-seeded user per role, no Google account required
- **Role-based access control** — four distinct roles with strictly enforced permissions
- **Multi-society support** — one user can belong to multiple societies
- **Google Drive integration** — receipts and reports stored in the society's own Drive
- **Configurable adapters** — switch database (PostgreSQL ↔ Supabase) or storage provider via environment variable

---

## Features

### Society Administrator
- Record income, expense, and transfer transactions with categories
- Attach receipts and documents (automatically stored in Google Drive)
- Manage transaction categories specific to the society
- Generate financial reports: Income Statement, Balance Sheet, Cash Flow Statement
- Reports automatically saved as PDF to society's Google Drive
- Manage society members and their roles

### Society Member
- Dashboard with total income, expenses, and balance for selected period
- View full transaction list with filters (month, quarter, year, custom range)
- Transaction detail view
- View generated reports (Income Statement, Balance Sheet, Cash Flow Statement)

### Auditor
- Read-only access to all transactions and reports
- View attached documents via Google Drive links
- Full filtering and search capabilities

### App Administrator
- Create and manage user accounts (via CLI script and admin panel)
- Assign users to societies with specific roles
- View system audit logs

---

## Tech Stack

| Layer | Technology | Version |
|-------|------------|---------|
| Frontend Framework | SvelteKit | 2.x |
| Mobile Bridge | Capacitor | 6.x |
| Styling | Tailwind CSS | 3.x |
| Backend Framework | Fastify (Node.js) | 4.x |
| Language | TypeScript | 5.x |
| Database | PostgreSQL | 15+ |
| Alt Database | Supabase | — |
| File Storage | Google Drive API | v3 |
| Authentication | Google OAuth 2.0 | — |
| Package Manager | yarn | 4.x |
| Monorepo | yarn workspaces | — |

---

## Architecture

This app uses a **monorepo** structure with a SvelteKit frontend, Fastify backend, and shared TypeScript types. The backend follows a layered architecture (routes → services → repositories → adapters) with pluggable adapters for database and file storage.

For detailed architecture documentation:
- **[docs/DESIGN.md](docs/DESIGN.md)** — Architecture decisions, technology rationale, adapter patterns
- **[docs/HLD.md](docs/HLD.md)** — System diagrams, component interactions, data flows
- **[docs/LLD.md](docs/LLD.md)** — Database schema, API contracts, TypeScript interfaces

---

## Prerequisites

Before you begin, ensure you have:

- **Node.js** 20+ ([download](https://nodejs.org/))
- **yarn** 4+ — `corepack enable && corepack prepare yarn@stable --activate`
- **PostgreSQL** 15+ running locally or accessible remotely
- **Google Cloud Console** project with:
  - OAuth 2.0 credentials configured
  - Google Drive API enabled
  - Google People API enabled
- **Git**

For mobile development (optional):
- **Xcode** 15+ (iOS, macOS only)
- **Android Studio** (Android)

---

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/your-org/society-reporting-app.git
cd society-reporting-app
```

### 2. Install Dependencies

```bash
yarn install
```

This installs dependencies for all workspaces (`apps/web`, `apps/api`, `packages/shared`).

### 3. Configure Environment Variables

```bash
# Backend
cp apps/api/.env.example apps/api/.env

# Frontend
cp apps/web/.env.example apps/web/.env
```

Edit both `.env` files with your configuration. See [Environment Variables](#environment-variables) for full reference.

### 4. Set Up the Database

```bash
yarn workspace api db:migrate
```

### 5. Create the First Admin User

```bash
yarn workspace api create-admin --email admin@yourdomain.com --name "Admin Name"
```

### 6. Start the Development Servers

```bash
# Start both API and web in parallel
yarn dev
```

The web app will be available at `http://localhost:5173` and the API at `http://localhost:3000`.

---

## Environment Variables

### Backend (`apps/api/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `PORT` | No | `3000` | API server port |
| `HOST` | No | `0.0.0.0` | API server host |
| `CORS_ORIGIN` | **Yes** | — | Frontend URL (e.g., `http://localhost:5173`) |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection string (e.g., `postgres://user:pass@localhost:5432/society_db`) |
| `DB_ADAPTER` | No | `postgres` | `postgres` or `supabase` |
| `GOOGLE_CLIENT_ID` | **Yes** | — | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | **Yes** | — | Google OAuth client secret |
| `GOOGLE_REDIRECT_URI` | **Yes** | — | OAuth callback URL (e.g., `http://localhost:3000/api/v1/auth/google/callback`) |
| `JWT_SECRET` | **Yes** | — | Secret for signing JWTs (min 32 chars). Generate: `openssl rand -base64 48` |
| `JWT_EXPIRES_IN` | No | `15m` | Access token expiry |
| `REFRESH_TOKEN_EXPIRES_IN` | No | `7d` | Refresh token expiry |
| `STORAGE_ADAPTER` | No | `google-drive` | `google-drive` or `local` |
| `ENCRYPTION_KEY` | **Yes** | — | AES-256 key for encrypting Drive tokens (64-char hex). Generate: `openssl rand -hex 32` |
| `LOG_LEVEL` | No | `info` | `trace`, `debug`, `info`, `warn`, or `error` |
| `MAX_UPLOAD_SIZE_MB` | No | `10` | Maximum file upload size in MB |

### Frontend (`apps/web/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `PUBLIC_API_URL` | **Yes** | API base URL (e.g., `http://localhost:3000/api/v1`) |
| `PUBLIC_GOOGLE_CLIENT_ID` | **Yes** | Google OAuth client ID (same as backend) |

---

## Google Cloud Setup

### 1. Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click **New Project** → enter a project name → **Create**
3. Select your new project

### 2. Enable Required APIs

In the Google Cloud Console, navigate to **APIs & Services → Library** and enable:
- **Google Drive API**
- **People API**

### 3. Configure OAuth Consent Screen

1. Go to **APIs & Services → OAuth consent screen**
2. Select **External** → **Create**
3. Fill in:
   - App name: `Society Reporting App`
   - User support email: your email
   - Developer contact: your email
4. Add scopes: `openid`, `email`, `profile`, `https://www.googleapis.com/auth/drive.file`
5. Add test users (for development)
6. Save

### 4. Create OAuth 2.0 Credentials

1. Go to **APIs & Services → Credentials**
2. Click **Create Credentials → OAuth 2.0 Client IDs**
3. Application type: **Web application**
4. Add **Authorized JavaScript origins**:
   - `http://localhost:5173` (development)
   - `https://yourdomain.com` (production)
5. Add **Authorized redirect URIs**:
   - `http://localhost:3000/api/v1/auth/google/callback` (development)
   - `https://api.yourdomain.com/api/v1/auth/google/callback` (production)
6. Click **Create**
7. Copy the **Client ID** and **Client Secret** to your `.env` files

---

## Database Setup

### Initialize the Database

```bash
# Create the database
createdb society_db

# Run all migrations
yarn workspace api db:migrate
```

### Migration Commands

```bash
# Run pending migrations
yarn workspace api db:migrate

# Check migration status
yarn workspace api db:status

# Rollback last migration
yarn workspace api db:rollback
```

### Seed Data (Development Only)

```bash
yarn workspace api db:seed
```

This creates four test users (one per role), the **Sunshine Heights** demo society with memberships, and eight sample transaction categories. See [Local Development — Test Accounts](#local-development--test-accounts) for credentials.

---

## Creating the First Admin User

The App Administrator account must be created via CLI script (no self-registration):

```bash
yarn workspace api create-admin --email admin@example.com --name "System Admin"
```

The user must then sign in via Google using the same email address to complete their account setup.

**Additional admin creation (after first login):**

Once logged in as App Admin, you can manage users via the Admin Panel at `/admin/users`.

> **Local development:** The seed script (`yarn workspace api db:seed`) already creates a pre-seeded App Admin test account. No need to run `create-admin` for local testing.

---

## Local Development — Test Accounts

For local testing, Google Sign-In is **not required**. The seed script creates one pre-configured user per role, all accessible via password login on the sign-in page.

### Setup

```bash
# 1. Run migrations (includes password_hash column)
yarn workspace api db:migrate

# 2. Seed test users, society, and categories
yarn workspace api db:seed
```

### Test Credentials

**Password for all accounts: `Test@1234`**

| Email | Role | Society |
|-------|------|---------|
| `app-admin@local.test` | App Administrator | — (global admin) |
| `society-admin@local.test` | Society Admin | Sunshine Heights |
| `member@local.test` | Member | Sunshine Heights |
| `auditor@local.test` | Auditor | Sunshine Heights |

### How to log in

1. Open `http://localhost:5173`
2. On the sign-in page, use the **email + password form** (below the Google button)
3. Enter any of the emails above with password `Test@1234`

The login page also shows a collapsible **"Test accounts"** hint with all credentials.

### Notes

- Password login is **disabled in production** (`NODE_ENV=production`). The endpoint returns `403 Forbidden` if called in a production environment.
- Re-running `db:seed` is idempotent — it upserts existing users and skips duplicate society/category entries.
- The seed script also creates eight transaction categories (four income, four expense) assigned to the Sunshine Heights society.

---

## Running Locally

### Start All Services

```bash
yarn dev
```

This runs both `apps/api` and `apps/web` in watch mode concurrently.

### Start Individually

```bash
# API only
yarn workspace api dev

# Web only
yarn workspace web dev
```

### Access the App

| Service | URL |
|---------|-----|
| Web App | http://localhost:5173 |
| API | http://localhost:3000 |
| Health Check | http://localhost:3000/health |

---

## Mobile Development (Capacitor)

### Initial Setup

```bash
# Install Capacitor CLI
yarn global add @capacitor/cli

# Add iOS platform (macOS only)
yarn workspace web cap add ios

# Add Android platform
yarn workspace web cap add android
```

### Build and Sync

```bash
# Build web app
yarn workspace web build

# Sync web build to native platforms
yarn workspace web cap sync
```

### Run on Device / Simulator

```bash
# iOS (opens Xcode)
yarn workspace web cap open ios

# Android (opens Android Studio)
yarn workspace web cap open android
```

### Notes

- The mobile app connects to the same API as the web app — update `PUBLIC_API_URL` to point to your accessible API endpoint (not `localhost`) when testing on a physical device
- Google OAuth deep links must be configured in `capacitor.config.ts` with your app's bundle ID

---

## Project Structure

```
society-reporting-app/
│
├── apps/
│   ├── web/                     # SvelteKit frontend (web + Capacitor mobile)
│   │   ├── src/
│   │   │   ├── routes/          # SvelteKit file-based routing
│   │   │   └── lib/             # Stores, API client, components, utils
│   │   ├── capacitor.config.ts
│   │   └── package.json
│   │
│   └── api/                     # Fastify backend API
│       ├── src/
│       │   ├── plugins/         # Fastify plugins (auth, rbac, db, storage)
│       │   ├── routes/          # Route handlers per resource
│       │   ├── services/        # Business logic
│       │   ├── repositories/    # Data access layer
│       │   └── adapters/        # DB and storage adapters
│       ├── migrations/          # SQL migration files
│       ├── scripts/             # CLI scripts (create-admin, etc.)
│       └── package.json
│
├── packages/
│   └── shared/                  # Shared TypeScript types and utilities
│       └── src/
│           └── types.ts
│
├── docs/
│   ├── DESIGN.md                # Architecture & technology decisions
│   ├── PRD.md                   # Product requirements
│   ├── HLD.md                   # High-level system design
│   └── LLD.md                   # Database schema, API contracts, component specs
│
├── .github/
│   └── workflows/               # CI/CD GitHub Actions
│
├── package.json                 # Workspace root (yarn workspaces)
└── README.md
```

---

## API Documentation

Full API endpoint documentation including request/response schemas is in **[docs/LLD.md — Section 4](docs/LLD.md#4-rest-api-endpoints)**.

### Quick Reference

| Resource | Base Path |
|----------|-----------|
| Authentication (Google OAuth) | `/api/v1/auth` |
| Authentication (local/dev) | `/api/v1/auth/local/login` |
| Users (App Admin) | `/api/v1/users` |
| Societies | `/api/v1/societies` |
| Members | `/api/v1/societies/:id/members` |
| Transactions | `/api/v1/societies/:id/transactions` |
| Categories | `/api/v1/societies/:id/categories` |
| Documents | `/api/v1/societies/:id/transactions/:id/documents` |
| Reports | `/api/v1/societies/:id/reports` |
| Dashboard | `/api/v1/societies/:id/dashboard` |

---

## Testing

### Run All Tests

```bash
yarn test
```

### Run by Workspace

```bash
# API unit + integration tests
yarn workspace api test

# Frontend unit tests
yarn workspace web test

# E2E tests (requires running app)
yarn workspace web test:e2e
```

### Test Coverage

```bash
yarn workspace api test:coverage
```

### Test Stack

| Type | Tool | Location |
|------|------|----------|
| Unit (services, utils) | Vitest | `apps/api/src/**/*.test.ts` |
| Integration (API routes) | Vitest + Docker Compose | `apps/api/tests/integration/` |
| Component (Svelte) | Vitest + Testing Library | `apps/web/src/**/*.test.ts` |
| E2E | Playwright | `apps/web/tests/e2e/` |

---

## Deployment

### Production Build

```bash
# Build all packages
yarn build

# Outputs:
#   apps/api/dist/          → Node.js API server
#   apps/web/build/         → Static SvelteKit build
```

---

### Production Deployment Guide

Follow these steps in order before going live.

#### Step 1 — Infrastructure Prerequisites

| Requirement | Notes |
|-------------|-------|
| Node.js 20+ runtime | On host server or Docker image |
| PostgreSQL 15+ (managed) | AWS RDS, Supabase, Railway, Neon, or self-hosted |
| HTTPS domain + TLS certificate | Required for Google OAuth redirect URIs and secure cookies |
| Process manager | PM2, systemd, or container orchestration (Docker, Kubernetes) |
| Reverse proxy | Nginx or Caddy in front of both API and web servers |

#### Step 2 — Environment Variables

Set all variables listed in [Environment Variables](#environment-variables) with production-safe values:

```bash
NODE_ENV=production
LOG_LEVEL=info
CORS_ORIGIN=https://yourapp.com
DATABASE_URL=postgres://user:pass@prod-db-host:5432/society_db
JWT_SECRET=<64-char random string>          # openssl rand -base64 48
ENCRYPTION_KEY=<64-char hex string>         # openssl rand -hex 32
GOOGLE_CLIENT_ID=<from Google Cloud Console>
GOOGLE_CLIENT_SECRET=<from Google Cloud Console>
GOOGLE_REDIRECT_URI=https://api.yourapp.com/api/v1/auth/google/callback
```

> **Critical:** `JWT_SECRET` and `ENCRYPTION_KEY` must be securely stored (e.g., AWS Secrets Manager, Vault). Do NOT commit to version control.

#### Step 3 — Database Migration

```bash
# Run all pending migrations against production DB
yarn workspace api db:migrate
```

> Do NOT run `db:seed` in production. The seed script is for local development only.

#### Step 4 — Build & Start API Server

```bash
yarn build

# Start API (or use PM2 / systemd)
node apps/api/dist/server.js
```

#### Step 5 — Deploy Frontend

```bash
# The SvelteKit build output is in apps/web/build/
# Deploy to any Node.js hosting (Railway, Fly.io, Vercel)
# or serve via Nginx as a static site
```

#### Step 6 — Configure Google OAuth for Production

Update **Authorized redirect URIs** in Google Cloud Console:
- Add `https://api.yourapp.com/api/v1/auth/google/callback`
- Remove any `localhost` entries if not needed

Update **Authorized JavaScript origins**:
- Add `https://yourapp.com`

Submit your OAuth consent screen for **Google verification** (required for external production users).

#### Step 7 — Create the First App Admin

```bash
yarn workspace api create-admin --email admin@yourorg.com --name "System Admin"
```

The admin must then sign in via Google with the same email to activate their account.

#### Step 8 — Smoke Test

- [ ] `GET https://api.yourapp.com/health` returns `200 OK`
- [ ] Google Sign-In redirects and completes without error
- [ ] App Admin can access `/admin/users`
- [ ] Society Admin can record a transaction

---

### API Server

```bash
# Start the production API server
node apps/api/dist/server.js
```

Recommended: run behind a process manager (PM2, systemd) or containerize with Docker.

### Frontend

The SvelteKit build output in `apps/web/build/` is a Node.js adapter output by default. Deploy to any Node.js hosting (Railway, Fly.io, Vercel, etc.) or configure the SvelteKit adapter for your target platform.

### Mobile Apps

```bash
# Build and sync
yarn workspace web build
yarn workspace web cap sync

# Submit via Xcode (iOS) or Android Studio (Android)
```

---

## Google Account Integration

Each society must link a Google account before receipts and reports can be saved to Drive. The following steps and responsible parties apply.

### Phase 1 — Google Cloud Project Setup

**Owner: DevOps / App Admin**

| Step | Action |
|------|--------|
| 1 | Create a Google Cloud project (or reuse existing) in [console.cloud.google.com](https://console.cloud.google.com) |
| 2 | Enable **Google Drive API** and **People API** under *APIs & Services → Library* |
| 3 | Create **OAuth 2.0 Web Client** credentials with correct redirect URIs |
| 4 | Copy `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` into the server's environment |

### Phase 2 — OAuth Consent Screen Verification (Production)

**Owner: App Admin (with Google Workspace contact)**

| Step | Action |
|------|--------|
| 1 | Go to *APIs & Services → OAuth consent screen* |
| 2 | Set Publishing Status to **In production** |
| 3 | Add required scopes: `openid`, `email`, `profile`, `https://www.googleapis.com/auth/drive.file` |
| 4 | Submit for **Google verification** — required so external users (outside your org) can sign in without seeing an "unverified app" warning |
| 5 | Monitor verification status (typically 1–5 business days) |

> **Note:** During development or for internal-only deployments, the app can remain in **Testing** mode. Only users added as test users in the consent screen will be able to log in.

### Phase 3 — Society Drive Linking (Per Society)

**Owner: Society Admin**

Each society admin must link their society's Google account once, after the app is deployed:

| Step | Action |
|------|--------|
| 1 | Log in to the app as Society Admin |
| 2 | Navigate to **Society Settings** |
| 3 | Click **Link Google Drive** |
| 4 | Sign in with the Google account that will own the society's Drive folder |
| 5 | Grant the requested Drive permissions |
| 6 | The app confirms: *"Drive linked — documents and reports are saved to Google Drive automatically."* |

> Each society is linked to its **own** Google account. Transactions uploaded and reports generated for that society are stored in that account's Drive under `Society Reporting App/<Society Name>/`.

### Summary of Owners

| Task | Responsible Party | When |
|------|-------------------|------|
| Google Cloud project + OAuth credentials | DevOps / App Admin | Once, before first deployment |
| OAuth consent screen production verification | App Admin | Once, before external users onboard |
| Society Google Drive linking | Society Admin | Once per society, after app is live |

---

## Documentation

| Document | Description |
|----------|-------------|
| [docs/DESIGN.md](docs/DESIGN.md) | Architecture overview, technology choices and rationale, adapter patterns, security and scalability design |
| [docs/PRD.md](docs/PRD.md) | Product requirements, user personas, functional requirements, user stories, NFRs, KPIs |
| [docs/HLD.md](docs/HLD.md) | System context diagram, component interactions, data flow diagrams, deployment topology |
| [docs/LLD.md](docs/LLD.md) | Full PostgreSQL DDL, TypeScript interfaces, adapter interfaces, all API endpoints, folder structure, error codes |
| [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Setup issues encountered during initial bootstrap, with root cause analysis and fixes |

---

## Contributing

### Branch Naming

| Type | Convention | Example |
|------|------------|---------|
| Feature | `feat/short-description` | `feat/transaction-categories` |
| Bug Fix | `fix/short-description` | `fix/drive-token-refresh` |
| Documentation | `docs/short-description` | `docs/update-api-reference` |
| Refactor | `refactor/short-description` | `refactor/report-service` |
| Chore | `chore/short-description` | `chore/update-dependencies` |

### Pull Request Process

1. Branch from `develop` (not `main`)
2. Write tests for new features
3. Ensure all tests pass: `yarn test`
4. Ensure no TypeScript errors: `yarn type-check`
5. Ensure linting passes: `yarn lint`
6. Open a PR against `develop` with a clear description
7. Minimum 1 approval required before merge
8. Squash merge to keep history clean

### Code Style

- **ESLint + Prettier** enforced via pre-commit hooks (Husky + lint-staged)
- TypeScript strict mode enabled (`"strict": true` in `tsconfig.json`)
- Run `yarn format` to auto-format before committing

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add transaction category management
fix: correct Drive token refresh on expiry
docs: update LLD with sessions table
```

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

*Built for corporate housing societies — making financial transparency simple.*
