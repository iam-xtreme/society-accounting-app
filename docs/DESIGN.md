# Society Reporting App — Design Document

**Version:** 1.0.0
**Date:** 2026-03-10
**Status:** Living Document

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Architecture Overview](#2-architecture-overview)
3. [Technology Stack](#3-technology-stack)
4. [Frontend Architecture](#4-frontend-architecture)
5. [Backend Architecture](#5-backend-architecture)
6. [Database Design Approach](#6-database-design-approach)
7. [File Storage Design](#7-file-storage-design)
8. [Authentication & Authorization](#8-authentication--authorization)
9. [Multi-Society Support](#9-multi-society-support)
10. [Security Architecture](#10-security-architecture)
11. [Scalability Considerations](#11-scalability-considerations)
12. [Maintenance Strategy](#12-maintenance-strategy)
13. [Configurable Adapters](#13-configurable-adapters)
14. [Development Workflow](#14-development-workflow)

---

## 1. Introduction

### Purpose

This document describes the software architecture for the **Society Reporting App** — a cross-platform (web + mobile) financial management and accounting system designed for corporate housing societies. It serves as the authoritative reference for technical decisions, trade-offs, and architectural patterns used throughout the system.

### Scope

This document covers the full-stack architecture including:
- Frontend web and mobile application
- RESTful backend API
- Database design strategy
- Third-party integrations (Google OAuth, Google Drive)
- Security, scalability, and maintainability considerations

### Intended Audience

- Software engineers on the development team
- DevOps / infrastructure engineers
- Technical project managers and leads
- Security reviewers

### Design Goals

| Goal | Description |
|------|-------------|
| **Correctness** | Financial data must be accurate and auditable at all times |
| **Security** | Strict role-based access; data isolated per society |
| **Maintainability** | Modular, well-typed codebase; easy to onboard new developers |
| **Scalability** | Stateless services; horizontal scaling without code changes |
| **Portability** | Adapter pattern allows switching DB and storage providers via config |
| **UX** | Fast, responsive interface for web and native mobile |

---

## 2. Architecture Overview

### Architectural Pattern: Modular Monolith

The backend is structured as a **modular monolith** — a single deployable Node.js process composed of clearly separated modules (auth, users, societies, transactions, reports). This is chosen over microservices because:

- The team is small; microservices overhead is not justified at this stage
- Financial workflows have strong transactional consistency requirements (ACID)
- Modular boundaries allow extraction into services later if scale demands it
- Simpler local development, testing, and deployment

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                          CLIENT LAYER                               │
│                                                                     │
│  ┌──────────────────────┐      ┌──────────────────────────────┐    │
│  │  Web Browser         │      │  Mobile (iOS / Android)       │    │
│  │  SvelteKit SPA       │      │  Capacitor + SvelteKit        │    │
│  └──────────┬───────────┘      └──────────────┬───────────────┘    │
└─────────────┼────────────────────────────────┼────────────────────┘
              │ HTTPS / REST API               │ HTTPS / REST API
┌─────────────▼────────────────────────────────▼────────────────────┐
│                         API LAYER (Fastify)                        │
│                                                                     │
│  Auth Plugin │ RBAC Plugin │ Route Handlers │ Service Layer        │
│                                                                     │
│  Repository Layer (DB Adapter) │ Storage Adapter                   │
└──────────┬──────────────────────────────────┬──────────────────────┘
           │                                  │
  ┌────────▼────────┐                ┌────────▼─────────────────┐
  │   PostgreSQL    │                │   Google Drive API v3    │
  │   (default)     │                │   (per-society folder)   │
  │   or Supabase   │                │   or future adapter      │
  └─────────────────┘                └──────────────────────────┘
           │
  ┌────────▼────────┐
  │  Google OAuth   │
  │  2.0 (auth)     │
  └─────────────────┘
```

### Layered Architecture (Backend)

```
┌─────────────────────────────────┐
│         Route Handlers          │  ← HTTP request/response, input validation
├─────────────────────────────────┤
│          Service Layer          │  ← Business logic, orchestration
├─────────────────────────────────┤
│        Repository Layer         │  ← Data access abstraction
├─────────────────────────────────┤
│        Adapter Interfaces       │  ← DB adapter, Storage adapter
├─────────────────────────────────┤
│     Infrastructure (DB/APIs)    │  ← PostgreSQL, Google Drive, Google OAuth
└─────────────────────────────────┘
```

---

## 3. Technology Stack

### Frontend

| Technology | Version | Rationale |
|------------|---------|-----------|
| **SvelteKit** | 2.x | Lightweight, compile-time reactivity; excellent performance; SSR/SPA flexibility; growing ecosystem |
| **Capacitor** | 6.x | Wraps SvelteKit web app as native iOS/Android app; shares 100% of codebase; access to native APIs |
| **Tailwind CSS** | 3.x | Utility-first CSS; consistent design system; no runtime overhead; pairs well with component-based UI |
| **TypeScript** | 5.x | Type safety across frontend/backend shared types; reduces runtime bugs; better IDE support |
| **Svelte Stores** | built-in | Lightweight reactive state management sufficient for this app's complexity; no external library needed |

**Why SvelteKit over React/Next.js?**
- Smaller bundle sizes (compiler-based, no virtual DOM runtime)
- Simpler state management built-in
- Better performance on lower-end Android devices (important for mobile users)
- First-class SSR and SPA modes in one framework

**Why Capacitor over React Native / Flutter?**
- Reuses existing SvelteKit web codebase with no rewrite
- Access to native device APIs (camera for receipt scanning, file system)
- Web-first: the web version works without Capacitor; mobile is additive

### Backend

| Technology | Version | Rationale |
|------------|---------|-----------|
| **Node.js** | 20 LTS | Stable, long-term support; large ecosystem; async I/O well-suited to API workloads |
| **Fastify** | 4.x | 2–3× faster than Express; built-in JSON schema validation; plugin architecture; TypeScript-first |
| **TypeScript** | 5.x | Type safety; shared types with frontend via `packages/shared`; reduces integration bugs |
| **Zod** | 3.x | Runtime schema validation and type inference for request bodies and config |
| **jsonwebtoken** | 9.x | JWT issuance and verification for session tokens |
| **pg / postgres.js** | latest | PostgreSQL client; used within the PostgresAdapter implementation |

**Why Fastify over Express?**
- Built-in JSON Schema validation (request bodies validated before handlers run)
- Plugin-based architecture enforces clean module separation
- Significantly higher throughput under load
- TypeScript support is first-class, not bolted on

### Database

| Technology | Version | Rationale |
|------------|---------|-----------|
| **PostgreSQL** | 15+ | ACID-compliant; excellent for financial data; rich JSON support; mature ecosystem; default choice |
| **Supabase** | — | Managed PostgreSQL with REST/realtime layer; opt-in via adapter config; useful for rapid prototyping |

### Infrastructure / Integrations

| Technology | Rationale |
|------------|-----------|
| **Google OAuth 2.0** | Simplifies user registration; leverages Google's security; single sign-on experience |
| **Google Drive API v3** | Documents/reports stored in society's own Google Drive; familiar to users; no additional storage cost |
| **Google People API** | Retrieves user profile (name, avatar) on first login |

---

## 4. Frontend Architecture

### Project Structure

```
apps/web/
├── src/
│   ├── routes/
│   │   ├── (auth)/
│   │   │   └── login/+page.svelte
│   │   └── (app)/
│   │       ├── +layout.svelte          # Auth guard, society context loader
│   │       ├── +layout.ts              # Load current user + society list
│   │       ├── dashboard/+page.svelte
│   │       ├── transactions/
│   │       │   ├── +page.svelte
│   │       │   ├── +page.ts
│   │       │   └── [id]/+page.svelte
│   │       ├── reports/+page.svelte
│   │       ├── society/
│   │       │   └── settings/+page.svelte   # Society Admin only
│   │       └── admin/
│   │           └── users/+page.svelte      # App Admin only
│   ├── lib/
│   │   ├── stores/
│   │   │   ├── auth.ts             # Current user, login/logout actions
│   │   │   ├── society.ts          # Active society, society list, switch action
│   │   │   └── ui.ts               # Toast notifications, loading states
│   │   ├── components/
│   │   │   ├── layout/             # Sidebar, Topbar, Breadcrumb
│   │   │   ├── transactions/       # TransactionTable, TransactionForm, TransactionCard
│   │   │   ├── reports/            # ReportCard, ReportGenerateModal
│   │   │   ├── shared/             # DateRangePicker, Button, Modal, Badge
│   │   │   └── auth/               # GoogleSignInButton
│   │   ├── api/
│   │   │   ├── client.ts           # Base fetch wrapper with auth headers
│   │   │   ├── transactions.ts     # Typed API calls for transactions
│   │   │   ├── reports.ts
│   │   │   ├── societies.ts
│   │   │   └── users.ts
│   │   └── utils/
│   │       ├── currency.ts         # Format monetary values
│   │       ├── dates.ts            # Date helpers
│   │       └── permissions.ts      # Role-based UI guards
│   └── app.html
├── capacitor.config.ts
├── svelte.config.js
├── tailwind.config.js
└── vite.config.ts
```

### Authentication Flow (Frontend)

```
1. User visits app  →  +layout.ts checks auth store
2. No session       →  Redirect to /login
3. User clicks "Sign in with Google"
4. Redirect to Google OAuth consent screen
5. Google redirects back to /auth/google/callback?code=...
6. Backend exchanges code for tokens, returns JWT
7. Frontend stores JWT in httpOnly cookie (handled by backend Set-Cookie)
8. User is redirected to /dashboard
9. Subsequent requests send cookie automatically
```

### State Management

Three primary stores:

```typescript
// auth.ts — current authenticated user
interface AuthStore {
  user: User | null;
  loading: boolean;
}

// society.ts — active society context
interface SocietyStore {
  activeSociety: Society | null;
  societies: Society[];           // all societies user belongs to
  userRole: SocietyRole | null;   // role in active society
}

// ui.ts — transient UI state
interface UIStore {
  toasts: Toast[];
  globalLoading: boolean;
}
```

### Route Guards

The `(app)/+layout.ts` runs on every protected route:

```typescript
export const load: LayoutLoad = async ({ fetch }) => {
  const user = await fetchCurrentUser(fetch);
  if (!user) throw redirect(302, '/login');
  const societies = await fetchUserSocieties(fetch);
  return { user, societies };
};
```

Individual pages check role via `permissions.ts` utilities; society-admin-only pages redirect unauthorized users.

### Capacitor Integration

- `capacitor.config.ts` points to the built SvelteKit output
- `npx cap sync` copies web build + native plugins to `ios/` and `android/`
- Native plugins used: `@capacitor/camera` (receipt photos), `@capacitor/filesystem` (local file cache), `@capacitor/app` (lifecycle events)
- Deep links configured so Google OAuth redirect returns to the app on mobile

---

## 5. Backend Architecture

### Project Structure

```
apps/api/
├── src/
│   ├── plugins/
│   │   ├── auth.ts          # Google OAuth flow, JWT cookie management
│   │   ├── rbac.ts          # Role guard decorator for routes
│   │   ├── database.ts      # Initializes and decorates DB adapter on Fastify instance
│   │   └── storage.ts       # Initializes and decorates storage adapter
│   ├── routes/
│   │   ├── auth.ts
│   │   ├── users.ts
│   │   ├── societies.ts
│   │   ├── members.ts
│   │   ├── transactions.ts
│   │   ├── categories.ts
│   │   ├── documents.ts
│   │   ├── reports.ts
│   │   └── dashboard.ts
│   ├── services/
│   │   ├── AuthService.ts
│   │   ├── UserService.ts
│   │   ├── SocietyService.ts
│   │   ├── TransactionService.ts
│   │   ├── ReportService.ts
│   │   └── DriveService.ts
│   ├── repositories/
│   │   ├── UserRepository.ts
│   │   ├── SocietyRepository.ts
│   │   ├── TransactionRepository.ts
│   │   └── ReportRepository.ts
│   ├── adapters/
│   │   ├── db/
│   │   │   ├── IDbAdapter.ts
│   │   │   ├── PostgresAdapter.ts
│   │   │   └── SupabaseAdapter.ts
│   │   └── storage/
│   │       ├── IStorageAdapter.ts
│   │       └── GoogleDriveAdapter.ts
│   ├── types/
│   │   └── index.ts         # Shared types (re-exported from packages/shared)
│   ├── config.ts            # Env-based configuration with Zod validation
│   ├── app.ts               # Fastify app factory
│   └── server.ts            # Entry point: creates app, starts listening
├── scripts/
│   └── create-admin.ts      # CLI: create first App Administrator
├── migrations/              # SQL migration files
└── tsconfig.json
```

### Fastify Plugin Architecture

```
Fastify Instance
├── plugin: @fastify/cookie        (cookie parsing)
├── plugin: @fastify/cors          (CORS config)
├── plugin: @fastify/multipart     (file upload)
├── plugin: database               (db adapter on fastify.db)
├── plugin: storage                (storage adapter on fastify.storage)
├── plugin: auth                   (decorates request.user after JWT verify)
├── plugin: rbac                   (adds requireRole() preHandler)
└── routes (registered under /api/v1/)
```

### Request Lifecycle

```
Request → CORS → Cookie Parse → Route Match → Auth Prehandler (verify JWT)
       → RBAC Prehandler (check role) → Schema Validation (Zod/JSON Schema)
       → Route Handler → Service → Repository → DB Adapter → PostgreSQL
       → Response (standardized envelope)
```

---

## 6. Database Design Approach

### Primary: PostgreSQL

PostgreSQL is the default and primary database. Key reasons:
- ACID transactions for financial data integrity
- Full `DECIMAL` precision for monetary amounts (no floating-point errors)
- Native JSON/JSONB columns for flexible metadata (report filters, audit log values)
- Row-level security (RLS) can be enabled as an additional layer
- Excellent migration tooling

### Migration Strategy

- SQL migration files stored in `apps/api/migrations/`
- Named with timestamp prefix: `001_initial_schema.sql`, `002_add_audit_logs.sql`
- Applied via a `migrate` npm script using `node-pg-migrate` or raw `psql`
- Migrations are idempotent and tracked in a `schema_migrations` table

### Configurable Adapter

The `IDbAdapter` interface abstracts all database operations. The active adapter is selected at startup based on `DB_ADAPTER` environment variable:

```
DB_ADAPTER=postgres   → uses PostgresAdapter  (default)
DB_ADAPTER=supabase   → uses SupabaseAdapter
```

Both adapters implement identical interfaces so no application code changes are needed when switching.

---

## 7. File Storage Design

### Google Drive (Default)

When a society administrator registers a society, they link the society's Google account. This provides:
- An OAuth refresh token stored encrypted in the `societies` table
- Ownership of all Drive files remains with the society (not the app)
- Familiar UI for administrators who already use Google Workspace

**Folder Hierarchy:**
```
[Society Google Drive Root]
└── Society Reporting App/
    └── [Society Name]/
        ├── Transactions/
        │   └── 2026/
        │       └── 03-March/
        │           └── receipt-{txId}-{filename}
        └── Reports/
            └── 2026/
                ├── income-statement-2026-Q1.pdf
                ├── balance-sheet-2026-02.pdf
                └── cash-flow-2026-01.pdf
```

### Storage Adapter Pattern

The `IStorageAdapter` interface abstracts file operations. Active adapter is set via `STORAGE_ADAPTER` env var:

```
STORAGE_ADAPTER=google-drive   → GoogleDriveAdapter  (default)
STORAGE_ADAPTER=local          → LocalFileAdapter    (dev/test only)
```

Future adapters (AWS S3, Azure Blob) can be added by implementing the interface.

---

## 8. Authentication & Authorization

### Google OAuth 2.0 Flow

```
User clicks "Sign in with Google"
        │
        ▼
Frontend redirects to:
  https://accounts.google.com/o/oauth2/v2/auth
  ?client_id=...&redirect_uri=/api/v1/auth/google/callback
  &scope=openid email profile
        │
        ▼ (user consents)
Google redirects to /api/v1/auth/google/callback?code=...
        │
        ▼
Backend: Exchange code for id_token + access_token
        │
        ▼
Backend: Verify id_token, extract email + google_id
        │
        ▼
Backend: Upsert user in DB, issue JWT (15min access + 7d refresh)
        │
        ▼
Backend: Set httpOnly, Secure, SameSite=Strict cookies
        │
        ▼
Frontend: Redirected to /dashboard — authenticated
```

### JWT Strategy

- **Access token**: 15-minute expiry, contains `{ userId, isAppAdmin }`
- **Refresh token**: 7-day expiry, stored hashed in `sessions` table
- **Storage**: httpOnly cookies — not accessible to JavaScript (XSS protection)
- **Rotation**: Refresh token is rotated on each use (refresh token rotation)

### RBAC Implementation

Roles are enforced at two layers:

1. **API layer** — Fastify prehandler checks JWT + society membership + role before handler runs
2. **Service layer** — Additional checks for cross-society data access

```typescript
// Role hierarchy
enum SocietyRole { SOCIETY_ADMIN = 'society_admin', MEMBER = 'member', AUDITOR = 'auditor' }

// Usage in routes
fastify.get('/societies/:id/transactions', {
  preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin', 'auditor'])],
  handler: transactionHandlers.list
});
```

### Society Admin Google Account Linking

When creating a society, the society admin authorizes the app to access the society's Google Drive:
- Redirect to Google OAuth with `scope=https://www.googleapis.com/auth/drive`
- Resulting refresh token is AES-256 encrypted and stored in `societies.google_drive_refresh_token_encrypted`
- The `DriveService` decrypts and uses this token for all Drive operations for that society

---

## 9. Multi-Society Support

### Data Model

A user can belong to multiple societies with different roles in each:

```
users  ←──── user_society_roles ────→  societies
              (user_id, society_id,
               role, created_at)
```

### Context Switching

- On login, the backend returns all societies the user belongs to
- Frontend stores this list in `society.ts` store
- User selects active society from a dropdown in the top navigation
- All subsequent API calls include the society ID in the path (`/societies/:id/...`)
- RBAC middleware verifies the requesting user has the required role in that specific society

### Data Isolation

- Every financial record (transactions, categories, documents, reports) has a `society_id` foreign key
- All repository queries include `WHERE society_id = $1` — cross-society data leakage is structurally prevented
- Audit logs are also scoped to `society_id`

---

## 10. Security Architecture

### Security Layers

| Layer | Mechanism |
|-------|-----------|
| **Transport** | HTTPS/TLS enforced in production; HSTS header |
| **Authentication** | Google OAuth 2.0; JWT in httpOnly cookies |
| **Session** | Refresh token rotation; revocation via `sessions` table |
| **Authorization** | RBAC at API and service layers; society-scoped queries |
| **Input Validation** | Zod schemas on all request bodies; parameterized SQL queries only |
| **File Upload** | MIME type validation; file size limits; virus scan hook (future) |
| **Secrets** | All secrets in environment variables; Drive refresh tokens AES-256 encrypted at rest |
| **Dependencies** | `npm audit` in CI pipeline; Dependabot alerts enabled |
| **Logging** | No PII in logs; financial amounts redacted in debug logs |

### SQL Injection Prevention

All database queries use parameterized statements — string concatenation into SQL is never used.

### XSS Prevention

- React/Svelte auto-escapes template output
- Content-Security-Policy header restricts script sources
- JWT stored in httpOnly cookies (not `localStorage`)

---

## 11. Scalability Considerations

### Stateless Backend

- No server-side session state — all session data in JWT or database
- Multiple API instances can run behind a load balancer without shared memory
- Database connection pooling via `pg-pool`

### Caching Strategy

| Data | Cache Location | TTL |
|------|---------------|-----|
| User profile | In-memory (per request) | Request lifetime |
| Society metadata | Redis (future) | 5 minutes |
| Dashboard aggregates | PostgreSQL materialized views | Refreshed nightly |
| Drive file URLs | Client-side Svelte store | Session lifetime |

### Database Scaling

- Read replicas for report generation queries (separate connection string)
- Indexes on all foreign keys and date columns used in filters
- Archival strategy: transactions older than 7 years moved to archive table

---

## 12. Maintenance Strategy

### Logging

- **Fastify built-in Pino logger** — structured JSON logs
- Log levels: `error`, `warn`, `info`, `debug`
- Production: `info` and above; Development: `debug`
- Log aggregation: ship to Grafana Loki or similar

### Monitoring

- Fastify metrics plugin exposes `/metrics` (Prometheus format)
- Health check endpoint: `GET /health` returns DB connectivity status
- Alerting on: API error rate > 1%, response p99 > 2s, DB connection failures

### CI/CD Pipeline

```
git push  →  GitHub Actions
  1. lint (ESLint + Prettier check)
  2. type-check (tsc --noEmit)
  3. unit tests (Vitest)
  4. integration tests (Docker Compose: postgres + api)
  5. build (vite build + tsc)
  6. deploy to staging  →  smoke tests  →  deploy to production
```

### Versioning

- Semantic versioning for API: URL-prefixed (`/api/v1/`, `/api/v2/`)
- Git tags for releases (`v1.0.0`)
- Changelog maintained in `CHANGELOG.md`

---

## 13. Configurable Adapters

### Database Adapter Interface

```typescript
// apps/api/src/adapters/db/IDbAdapter.ts
export interface IDbAdapter {
  query<T>(sql: string, params?: unknown[]): Promise<T[]>;
  queryOne<T>(sql: string, params?: unknown[]): Promise<T | null>;
  transaction<T>(fn: (trx: IDbAdapter) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}
```

### Storage Adapter Interface

```typescript
// apps/api/src/adapters/storage/IStorageAdapter.ts
export interface IStorageAdapter {
  uploadFile(options: UploadOptions): Promise<UploadResult>;
  getFileUrl(fileId: string): Promise<string>;
  deleteFile(fileId: string): Promise<void>;
  createFolder(name: string, parentId?: string): Promise<{ folderId: string }>;
  setReadPermission(fileId: string, emailAddress: string): Promise<void>;
}

export interface UploadOptions {
  societyId: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  parentFolderId?: string;
}

export interface UploadResult {
  fileId: string;
  webViewLink: string;
  webContentLink: string;
}
```

### Configuration Selection

```typescript
// apps/api/src/config.ts
export const config = z.object({
  DB_ADAPTER: z.enum(['postgres', 'supabase']).default('postgres'),
  STORAGE_ADAPTER: z.enum(['google-drive', 'local']).default('google-drive'),
  // ... other config
}).parse(process.env);

// apps/api/src/plugins/database.ts
const adapter = config.DB_ADAPTER === 'supabase'
  ? new SupabaseAdapter(config)
  : new PostgresAdapter(config);
fastify.decorate('db', adapter);
```

---

## 14. Development Workflow

### Repository Structure (Monorepo)

```
society-reporting-app/
├── apps/
│   ├── web/          # SvelteKit frontend
│   └── api/          # Fastify backend
├── packages/
│   └── shared/       # Shared TypeScript types and utilities
├── docs/             # Architecture documents
├── scripts/          # Dev/infra scripts
└── package.json      # Workspace root (yarn workspaces)
```

### Git Branching

- `main` — production-ready code; protected; requires PR + review
- `develop` — integration branch; CI runs on all pushes
- Feature branches: `feat/transaction-categories`
- Bug fixes: `fix/drive-token-refresh`
- Documentation: `docs/update-lld`

### Code Quality

- **ESLint** with `@typescript-eslint` — enforced in CI
- **Prettier** — auto-format on commit (lint-staged + husky)
- **Vitest** — unit and integration tests; minimum 80% coverage on services
- **PR reviews** — minimum 1 approval required before merge to `main`

### Testing Strategy

| Type | Tool | Scope |
|------|------|-------|
| Unit | Vitest | Services, utilities, adapters (mocked DB) |
| Integration | Vitest + Docker | API routes with real PostgreSQL |
| E2E | Playwright | Critical user journeys (login, record transaction, generate report) |
| Type checking | `tsc --noEmit` | All TypeScript |
