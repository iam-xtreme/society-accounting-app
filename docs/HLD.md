# Society Reporting App — High-Level Design (HLD)

**Version:** 1.1.0
**Date:** 2026-03-10
**Status:** Approved for Development

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [System Context Diagram](#2-system-context-diagram)
3. [Component Overview](#3-component-overview)
4. [Frontend Component Architecture](#4-frontend-component-architecture)
5. [Backend Component Architecture](#5-backend-component-architecture)
6. [Database Architecture](#6-database-architecture)
7. [Google Drive Integration Architecture](#7-google-drive-integration-architecture)
8. [Authentication & Authorization Flow](#8-authentication--authorization-flow)
9. [Multi-Society Architecture](#9-multi-society-architecture)
10. [Data Flow Diagrams](#10-data-flow-diagrams)
11. [Integration Architecture](#11-integration-architecture)
12. [Deployment Architecture](#12-deployment-architecture)
13. [Security Architecture](#13-security-architecture)
14. [Non-Functional Architecture](#14-non-functional-architecture)
15. [Technology Dependency Map](#15-technology-dependency-map)

---

## 1. Introduction

### Purpose

This High-Level Design document provides a comprehensive overview of the system architecture for the Society Reporting App. It describes major system components, their responsibilities, interactions, and key design decisions. It serves as the primary reference for development teams implementing the system.

### Scope

This document covers:
- System boundary and external actors
- Component architecture for frontend and backend
- Database entity overview
- Integration architecture (Google OAuth, Google Drive)
- Security and authentication architecture
- Deployment topology

### Document Conventions

- **Component** — A logical unit with a clear responsibility boundary
- **Actor** — A human user or external system interacting with the application
- **Adapter** — An interchangeable implementation behind a stable interface
- **Society Context** — The currently active society within the app for a given user session

### References

- `docs/DESIGN.md` — Architecture decisions and technology rationale
- `docs/PRD.md` — Product requirements
- `docs/LLD.md` — Detailed database schema, API contracts, component specs

---

## 2. System Context Diagram

```
╔═══════════════════════════════════════════════════════════════════════════╗
║                          EXTERNAL ACTORS                                  ║
║                                                                           ║
║  ┌─────────────┐  ┌─────────────┐  ┌───────────┐  ┌────────────────┐   ║
║  │   Society   │  │   Society   │  │  Auditor  │  │     App        │   ║
║  │   Admin     │  │   Member    │  │           │  │  Administrator │   ║
║  └──────┬──────┘  └──────┬──────┘  └─────┬─────┘  └───────┬────────┘   ║
╚═════════╪═══════════════╪════════════════╪════════════════╪════════════╝
          │               │                │                │
          │  HTTPS (Web Browser / Capacitor Mobile App)     │
          ▼               ▼                ▼                ▼
╔═══════════════════════════════════════════════════════════════════════════╗
║                        FRONTEND LAYER                                     ║
║                    SvelteKit 2.x + Capacitor 6.x                         ║
║                                                                           ║
║   ┌─────────────────────────────────────────────────────────────────┐   ║
║   │  Web SPA (Browser)          │  Mobile App (iOS / Android)       │   ║
║   │  Static files served        │  Capacitor native wrapper          │   ║
║   │  from CDN / server          │  App Store / Play Store            │   ║
║   └─────────────────────────────────────────────────────────────────┘   ║
╚══════════════════════════════╪════════════════════════════════════════════╝
                               │ REST API calls (HTTPS + JWT cookie)
                               ▼
╔═══════════════════════════════════════════════════════════════════════════╗
║                         API LAYER                                         ║
║                  Node.js 20 + Fastify 4.x (TypeScript)                   ║
║                                                                           ║
║   Auth Plugin │ RBAC Plugin │ Route Handlers │ Services │ Repositories   ║
╚════════════╪══════════════════════════════════════════╪════════════════════╝
             │                                          │
      ┌──────▼──────┐                          ┌───────▼────────────┐
      │  PostgreSQL │                          │   Google APIs      │
      │  Database   │                          │                    │
      │  (primary)  │                          │  ┌──────────────┐  │
      │             │                          │  │ Google OAuth │  │
      │  or Supabase│                          │  │   2.0        │  │
      │  (adapter)  │                          │  └──────────────┘  │
      └─────────────┘                          │  ┌──────────────┐  │
                                               │  │ Google Drive │  │
                                               │  │   API v3     │  │
                                               │  └──────────────┘  │
                                               │  ┌──────────────┐  │
                                               │  │ Google People│  │
                                               │  │   API        │  │
                                               │  └──────────────┘  │
                                               └────────────────────┘
```

---

## 3. Component Overview

| Component | Technology | Responsibility |
|-----------|------------|----------------|
| **Web Frontend** | SvelteKit 2.x | SPA served to browsers; all UI components, routing, auth guards |
| **Mobile App** | Capacitor 6.x | Wraps web frontend as native iOS/Android app; native camera/filesystem access |
| **API Server** | Node.js + Fastify 4.x | RESTful API; authentication; RBAC; business logic; DB and Drive orchestration |
| **PostgreSQL** | PostgreSQL 15+ | Primary data store for users, societies, transactions, reports metadata |
| **Supabase Adapter** | Supabase | Optional replacement for direct PostgreSQL (configurable via env var) |
| **Google OAuth** | Google Identity | User authentication; issues OAuth tokens for user identity |
| **Google Drive API** | Drive API v3 | Stores uploaded receipts and generated reports in society's Drive |
| **Google People API** | People API | Retrieves user profile (name, avatar) on first login |

---

## 4. Frontend Component Architecture

### SvelteKit Route Structure

```
(auth) group — unauthenticated routes
├── /login                     → GoogleSignInButton, redirect after auth

(app) group — authenticated routes (guarded by +layout.ts)
├── /dashboard                 → Summary stats, quick filters, recent transactions
├── /transactions              → Transaction list (paginated, filterable)
│   └── /transactions/[id]     → Transaction detail + attachments
├── /reports                   → Report list + Generate Report modal
├── /society/settings          → Society profile, Google Drive link status  [Admin only]
├── /society/members           → Member list, add/remove/change role       [Admin only]
├── /society/categories        → Manage transaction categories              [Admin only]
└── /admin/users               → Global user management                    [App Admin only]
```

### Layout & Auth Guard

```
+layout.ts (app group)
   │
   ├── Calls GET /api/v1/auth/me
   ├── If 401 → redirect to /login
   ├── Loads user societies list
   ├── Sets auth store + society store
   └── Returns { user, societies } to all child pages

+layout.svelte (app group)
   ├── Sidebar: navigation items filtered by role
   ├── Topbar: society switcher dropdown, user avatar, logout
   └── <slot /> for page content
```

### State Stores (Svelte)

```
┌────────────────────────────────────────────────────────┐
│                    Svelte Stores                       │
│                                                        │
│  authStore          societyStore         uiStore       │
│  ─────────          ────────────         ───────       │
│  user: User|null    activeSociety        toasts[]      │
│  isLoading          societies[]          isLoading     │
│  isAppAdmin         userRole             modals{}      │
│                     switch(id)                         │
└────────────────────────────────────────────────────────┘
```

### Component Hierarchy

```
App Layout
├── Sidebar
│   ├── NavItem (Dashboard)
│   ├── NavItem (Transactions) [all roles]
│   ├── NavItem (Reports)      [all roles]
│   ├── NavItem (Members)      [admin only]
│   └── NavItem (Admin Panel)  [app admin only]
├── Topbar
│   ├── SocietySwitcher
│   └── UserMenu
└── PageContent
    ├── DashboardPage
    │   ├── SummaryCard (Income / Expenses / Balance)
    │   ├── DateRangeFilter
    │   └── RecentTransactionsList
    ├── TransactionsPage
    │   ├── TransactionFilters
    │   ├── TransactionTable
    │   └── TransactionFormModal    [admin only]
    ├── ReportsPage
    │   ├── ReportList
    │   └── GenerateReportModal     [admin only]
    └── AdminPages (app admin only)
        └── UserTable
```

### Capacitor Native Integration

```
Web Build (SvelteKit static output)
        │
        ▼
capacitor.config.ts
        │
        ├── iOS: XCode project in /ios
        └── Android: Gradle project in /android

Native Plugins Used:
  @capacitor/camera          → Receipt photo capture
  @capacitor/filesystem      → Local file cache for offline viewing
  @capacitor/app             → App lifecycle (background/foreground)
  @capacitor/browser         → Open Google Drive links in in-app browser
```

---

## 5. Backend Component Architecture

### Fastify Plugin Architecture

```
Fastify Instance
│
├── Core Plugins (registered first)
│   ├── @fastify/helmet          — Security headers
│   ├── @fastify/cors            — CORS policy (allow frontend origin)
│   ├── @fastify/cookie          — Cookie parsing
│   ├── @fastify/multipart       — Multipart form-data (file uploads)
│   └── @fastify/rate-limit      — Rate limiting per IP
│
├── App Plugins (registered in dependency order)
│   ├── database.ts              — Initializes DB adapter, decorates fastify.db
│   ├── storage.ts               — Initializes storage adapter, decorates fastify.storage
│   ├── auth.ts                  — JWT verification, decorates request.user
│   └── rbac.ts                  — Role guard helpers, decorates fastify.requireRole()
│
└── Routes (registered under /api/v1)
    ├── auth.ts                  — POST /auth/google/callback, POST /auth/logout, GET /auth/me
    ├── users.ts                 — CRUD for users (App Admin)
    ├── societies.ts             — CRUD for societies
    ├── members.ts               — Manage society membership
    ├── transactions.ts          — CRUD for transactions
    ├── categories.ts            — CRUD for categories
    ├── documents.ts             — Upload/view/delete documents
    ├── reports.ts               — Generate and list reports
    └── dashboard.ts             — Aggregated summary stats
```

### Service Layer Responsibilities

```
AuthService
  ├── exchangeGoogleCode(code) → { user, accessToken, refreshToken }
  ├── localLogin(email, password) → { user, accessToken, refreshToken }   (dev only)
  ├── verifyJwt(token) → payload
  └── issueTokens(userId) → { accessToken, refreshToken }

UserService
  ├── findOrCreateFromGoogle(googleProfile) → User
  ├── getUserSocieties(userId) → UserSocietyRole[]
  └── updateUser(id, data) → User

SocietyService
  ├── createSociety(data, adminUserId) → Society
  ├── linkGoogleDrive(societyId, refreshToken) → void
  └── getSocietyMembers(societyId) → UserSocietyRole[]

TransactionService
  ├── createTransaction(data, societyId, userId) → Transaction
  ├── listTransactions(societyId, filters) → PaginatedResult<Transaction>
  ├── updateTransaction(id, data, userId) → Transaction
  └── deleteTransaction(id, userId) → void

ReportService
  ├── generateIncomeStatement(societyId, from, to) → Buffer (PDF)
  ├── generateBalanceSheet(societyId, date) → Buffer (PDF)
  ├── generateCashFlow(societyId, from, to) → Buffer (PDF)
  └── saveReportToDrive(societyId, buffer, metadata) → Report

DriveService
  ├── getAuthorizedClient(societyId) → OAuth2Client
  ├── uploadFile(societyId, file, parentFolder) → { fileId, webViewLink }
  ├── createFolderIfNotExists(societyId, path) → folderId
  └── ensureFolderStructure(societyId) → void
```

### Repository Layer

```
UserRepository        → users table
SocietyRepository     → societies + user_society_roles tables
TransactionRepository → transactions + transaction_categories tables
DocumentRepository    → documents table
ReportRepository      → reports table
AuditLogRepository    → audit_logs table
SessionRepository     → sessions table
```

---

## 6. Database Architecture

### Entity Relationship Overview

```
┌──────────┐     ┌──────────────────────┐     ┌────────────┐
│  users   │────<│  user_society_roles  │>────│ societies  │
└──────────┘     └──────────────────────┘     └──────┬─────┘
                                                      │
                    ┌─────────────────────────────────┤
                    │                                 │
             ┌──────▼──────────┐              ┌──────▼──────────┐
             │   transactions  │              │    reports      │
             └──────┬──────────┘              └─────────────────┘
                    │
          ┌─────────┴──────────┐
          │                    │
   ┌──────▼──────┐     ┌───────▼──────────────┐
   │  documents  │     │ transaction_categories│
   └─────────────┘     └──────────────────────┘

   ┌─────────────┐     ┌─────────────┐
   │ audit_logs  │     │  sessions   │
   └─────────────┘     └─────────────┘
```

### Key Entities

| Entity | Primary Responsibility |
|--------|----------------------|
| `users` | All system users; Google identity linked via `google_id` |
| `societies` | Society profiles; stores encrypted Drive refresh token |
| `user_society_roles` | Many-to-many: user ↔ society with role per pair |
| `transactions` | Financial events (income/expense/transfer) with category and Drive doc reference |
| `transaction_categories` | Society-specific categories; type-tagged (income/expense) |
| `documents` | Drive file references attached to transactions |
| `reports` | Generated report metadata (type, period, Drive file ID) |
| `audit_logs` | Immutable log of all data mutations |
| `sessions` | Hashed refresh tokens for session management and revocation |

---

## 7. Google Drive Integration Architecture

### OAuth Token Management Per Society

```
Society Setup Flow:
┌─────────────┐
│ Society     │  1. Admin clicks "Link Google Drive"
│ Admin       │─────────────────────────────────────────────────────►
└─────────────┘
                2. Redirect to Google OAuth consent
                   scope: https://www.googleapis.com/auth/drive
                            https://www.googleapis.com/auth/drive.file
                ◄─────────────────────────────────────────────────────
                3. Google returns authorization code
                ─────────────────────────────────────────────────────►
                4. Backend exchanges code for { access_token, refresh_token }
                5. Encrypt refresh_token with AES-256 (ENCRYPTION_KEY env var)
                6. Store encrypted token in societies.google_drive_refresh_token_encrypted
                7. Create Drive folder structure for society
```

### Drive Folder Hierarchy

```
[Society's Google Drive Root]
└── Society Reporting App/
    └── [Society Name] (e.g., "Sunshine Heights CHS")/
        ├── Transactions/
        │   ├── 2025/
        │   │   ├── 01-January/
        │   │   │   └── receipt-{txId}-{originalFilename}
        │   │   └── 12-December/
        │   │       └── invoice-{txId}-{originalFilename}
        │   └── 2026/
        │       └── 03-March/
        │           └── receipt-{txId}-{originalFilename}
        └── Reports/
            ├── 2025/
            │   ├── income-statement-2025-Q4.pdf
            │   └── balance-sheet-2025-12-31.pdf
            └── 2026/
                └── income-statement-2026-Q1.pdf
```

### Drive API Call Flow (Document Upload)

```
1. Society Admin submits transaction form with receipt file
2. API route handler receives multipart form data
3. TransactionService.createTransaction() is called
4. Transaction record saved to PostgreSQL (gets ID)
5. DriveService.getAuthorizedClient(societyId)
   → Decrypt refresh token from DB
   → Exchange refresh token for access token
   → Return Google OAuth2Client
6. DriveService.ensureFolderPath(societyId, year, month)
   → Check if folder exists (query Drive API)
   → Create if not exists
   → Return folder ID
7. DriveService.uploadFile(client, buffer, fileName, mimeType, folderId)
   → POST to Drive API multipart upload
   → Returns { id, webViewLink }
8. Document record saved to documents table with drive_file_id
9. Transaction updated with document association
10. Response returned to client
```

### Permission Model

| File Type | Owner | Read Access |
|-----------|-------|-------------|
| Transaction receipts | Society Google Account | Society Admin + Auditor (via Drive link) |
| Generated reports | Society Google Account | Society Admin + Auditor (via Drive link) |
| App folder | Society Google Account | Only the society's Google account + service credential |

---

## 8. Authentication & Authorization Flow

### Google OAuth 2.0 Login Flow

```
Browser/App                 Fastify API              Google Servers
    │                           │                         │
    │  Click "Sign in with       │                         │
    │  Google"                  │                         │
    │──────────────────────────►│                         │
    │                           │  Build OAuth URL        │
    │                           │  (client_id, scope,     │
    │                           │   redirect_uri, state)  │
    │◄──────────────────────────│                         │
    │  Redirect to Google        │                         │
    │─────────────────────────────────────────────────────►
    │                           │                         │
    │  User approves consent    │                         │
    │◄─────────────────────────────────────────────────────
    │  Redirect to /api/v1/auth/google/callback?code=...   │
    │──────────────────────────►│                         │
    │                           │  Exchange code          │
    │                           │─────────────────────────►
    │                           │◄─────────────────────────
    │                           │  { id_token, access_token,
    │                           │    refresh_token }      │
    │                           │                         │
    │                           │  Verify id_token        │
    │                           │  Extract: email,        │
    │                           │  google_id, name, avatar│
    │                           │                         │
    │                           │  Upsert user in DB      │
    │                           │  Issue JWT (15min) +    │
    │                           │  Refresh token (7d)     │
    │                           │  Set httpOnly cookies   │
    │◄──────────────────────────│                         │
    │  302 Redirect to /dashboard
    │
```

### Local Password Login Flow (Development Only)

```
Browser/App                 Fastify API
    │                           │
    │  POST /auth/local/login   │
    │  { email, password }      │
    │──────────────────────────►│
    │                           │  NODE_ENV=production? → 403 Forbidden
    │                           │
    │                           │  Lookup user by email
    │                           │  bcryptjs.compare(password, password_hash)
    │                           │  If mismatch → 401 Unauthorized
    │                           │
    │                           │  Issue JWT (15min) +
    │                           │  Refresh token (7d)
    │                           │  Set httpOnly cookies
    │◄──────────────────────────│
    │  200 OK + AuthResponse    │
```

> This endpoint is **blocked in production** (`NODE_ENV=production`). It exists solely to allow local development without requiring a Google account.

---

### RBAC Enforcement Architecture

```
Incoming Request
       │
       ▼
┌─────────────────────────────────────────────────────┐
│  auth preHandler                                    │
│  1. Extract JWT from cookie                         │
│  2. Verify signature + expiry                       │
│  3. Load user from DB                               │
│  4. Attach to request.user                          │
└─────────────────┬───────────────────────────────────┘
                  │ (if no valid JWT → 401)
                  ▼
┌─────────────────────────────────────────────────────┐
│  rbac preHandler (route-specific)                   │
│  1. Extract societyId from route params             │
│  2. Look up user_society_roles for this user+society│
│  3. Check if role is in allowedRoles[]              │
│  4. Attach request.societyRole                      │
└─────────────────┬───────────────────────────────────┘
                  │ (if insufficient role → 403)
                  ▼
         Route Handler Executes
```

### Role Capabilities Matrix

| Feature | App Admin | Society Admin | Member | Auditor |
|---------|-----------|---------------|--------|---------|
| Create/Edit/Delete Users | ✅ | ❌ | ❌ | ❌ |
| Create Society | ✅ | ❌ | ❌ | ❌ |
| Manage Society Members | ❌ | ✅ | ❌ | ❌ |
| Record Transactions | ❌ | ✅ | ❌ | ❌ |
| Edit/Delete Transactions | ❌ | ✅ | ❌ | ❌ |
| View All Transactions | ❌ | ✅ | ✅ (read) | ✅ (read) |
| View Attachments (Drive) | ❌ | ✅ | ❌ | ✅ |
| Generate Reports | ❌ | ✅ | ❌ | ❌ |
| View Reports | ❌ | ✅ | ✅ (read) | ✅ |
| View Audit Logs | ✅ | ❌ | ❌ | ❌ |

---

## 9. Multi-Society Architecture

### Data Model

```
     users                user_society_roles              societies
┌──────────────┐         ┌───────────────────────┐      ┌──────────────┐
│ id           │         │ id                    │      │ id           │
│ google_id    │─────────│ user_id (FK → users)  │      │ name         │
│ email        │         │ society_id (FK →      │──────│ google_acct  │
│ name         │         │             societies)│      │ drive_folder │
│ is_app_admin │         │ role ENUM             │      │ ...          │
└──────────────┘         │  (society_admin,      │      └──────────────┘
                         │   member, auditor)    │
                         │ created_at            │
                         └───────────────────────┘
                         UNIQUE(user_id, society_id)
```

### Society Context Switching Flow

```
1. User logs in → API returns user + all_societies (via user_society_roles)
2. Frontend: society.ts store holds { activeSociety, societies[], userRole }
3. User clicks society switcher → selects different society
4. society.ts: activeSociety updated, userRole updated to role in new society
5. Navigation items re-render based on new userRole
6. All subsequent API calls use new activeSociety.id in URL path
7. Backend RBAC checks role in the new societyId on every request
```

### Data Isolation Guarantee

Every table that holds society data has a `society_id` column:

```sql
-- Example: No cross-society data leakage possible
SELECT * FROM transactions
WHERE society_id = $1   -- always scoped; injected by repository layer
  AND deleted_at IS NULL;
```

The repository layer always injects `society_id` from `request.params.societyId`, which has already been RBAC-validated by the preHandler.

---

## 10. Data Flow Diagrams

### Flow 1: User Login

```
User           Frontend          API Server          Google            Database
 │                │                   │                │                  │
 │ Click Sign In  │                   │                │                  │
 │───────────────►│                   │                │                  │
 │                │  GET /auth/google │                │                  │
 │                │──────────────────►│                │                  │
 │                │◄──────────────────│ 302 → Google   │                  │
 │◄───────────────│ Redirect          │                │                  │
 │─────────────────────────────────────────────────────►                  │
 │ Approve consent                    │                │                  │
 │◄─────────────────────────────────────────────────────                  │
 │ Redirect /callback?code=...        │                │                  │
 │               │  GET /auth/google/callback?code=... │                  │
 │               │──────────────────►│                │                  │
 │               │                   │ Exchange code  │                  │
 │               │                   │───────────────►│                  │
 │               │                   │◄───────────────│ id_token         │
 │               │                   │                │                  │
 │               │                   │ Upsert user    │                  │
 │               │                   │──────────────────────────────────►│
 │               │                   │◄──────────────────────────────────│
 │               │                   │ Issue JWT + Set cookie             │
 │               │◄──────────────────│ 302 /dashboard │                  │
 │◄──────────────│ Load dashboard     │                │                  │
```

### Flow 2: Record Transaction with Attachment

```
Society Admin    Frontend          API Server     PostgreSQL      Google Drive
     │               │                 │               │               │
     │ Fill form,    │                 │               │               │
     │ attach receipt│                 │               │               │
     │──────────────►│                 │               │               │
     │               │ POST /societies/│               │               │
     │               │ {id}/transactions               │               │
     │               │ (multipart)     │               │               │
     │               │────────────────►│               │               │
     │               │                 │ Validate RBAC │               │
     │               │                 │ Validate body │               │
     │               │                 │               │               │
     │               │                 │ INSERT txn    │               │
     │               │                 │──────────────►│               │
     │               │                 │◄──────────────│ txn.id        │
     │               │                 │               │               │
     │               │                 │ Get Drive auth│               │
     │               │                 │ Upload file   │               │
     │               │                 │───────────────────────────────►
     │               │                 │◄─── { fileId, webViewLink } ───
     │               │                 │               │               │
     │               │                 │ INSERT document               │
     │               │                 │──────────────►│               │
     │               │                 │               │               │
     │               │                 │ INSERT audit_log              │
     │               │                 │──────────────►│               │
     │               │◄────────────────│ 201 { transaction }           │
     │◄──────────────│ Show success    │               │               │
```

### Flow 3: Generate Financial Report

```
Society Admin    Frontend          API Server     PostgreSQL    Google Drive   PDF Engine
     │               │                 │               │               │           │
     │ Select report │                 │               │               │           │
     │ type + period │                 │               │               │           │
     │──────────────►│                 │               │               │           │
     │               │ POST /societies/│               │               │           │
     │               │ {id}/reports/   │               │               │           │
     │               │ generate        │               │               │           │
     │               │────────────────►│               │               │           │
     │               │                 │ Validate RBAC │               │           │
     │               │                 │               │               │           │
     │               │                 │ Fetch txns for│               │           │
     │               │                 │ period        │               │           │
     │               │                 │──────────────►│               │           │
     │               │                 │◄──────────────│               │           │
     │               │                 │               │               │           │
     │               │                 │ Generate PDF  │               │           │
     │               │                 │───────────────────────────────────────────►
     │               │                 │◄─────────────────────────────────── Buffer│
     │               │                 │               │               │           │
     │               │                 │ Upload PDF    │               │           │
     │               │                 │───────────────────────────────►           │
     │               │                 │◄─── { fileId, webViewLink } ───           │
     │               │                 │               │               │           │
     │               │                 │ INSERT report │               │           │
     │               │                 │──────────────►│               │           │
     │               │◄────────────────│ 201 { report }│               │           │
     │◄──────────────│ Show report card│               │               │           │
```

### Flow 4: Member Views Dashboard

```
Member           Frontend          API Server     PostgreSQL
  │                  │                 │               │
  │ Load /dashboard  │                 │               │
  │─────────────────►│                 │               │
  │                  │ GET /societies/ │               │
  │                  │ {id}/dashboard  │               │
  │                  │?period=current_month            │
  │                  │────────────────►│               │
  │                  │                 │ Validate RBAC │
  │                  │                 │ (member role) │
  │                  │                 │               │
  │                  │                 │ Aggregate txns│
  │                  │                 │ for period    │
  │                  │                 │──────────────►│
  │                  │                 │◄──────────────│
  │                  │◄────────────────│ { income,     │
  │                  │                 │   expenses,   │
  │                  │                 │   balance,    │
  │                  │                 │   recentTxns }│
  │◄─────────────────│ Render dashboard│               │
```

---

## 11. Integration Architecture

### Google OAuth 2.0

| Endpoint | Purpose |
|----------|---------|
| `https://accounts.google.com/o/oauth2/v2/auth` | Authorization URL (user consent) |
| `https://oauth2.googleapis.com/token` | Token exchange (code → tokens) |
| `https://oauth2.googleapis.com/tokeninfo` | ID token verification |
| `https://oauth2.googleapis.com/revoke` | Session revocation on logout |

**Scopes requested (user login):**
- `openid` — ID token
- `email` — User email address
- `profile` — Name and avatar

**Scopes requested (society Drive linking):**
- `https://www.googleapis.com/auth/drive.file` — Create and manage files the app creates

### Google Drive API v3

| Operation | API Call |
|-----------|----------|
| Create folder | `POST /drive/v3/files` with `mimeType: 'application/vnd.google-apps.folder'` |
| Upload file | `POST /upload/drive/v3/files?uploadType=multipart` |
| List files in folder | `GET /drive/v3/files?q='{folderId}' in parents` |
| Get file metadata | `GET /drive/v3/files/{fileId}` |
| Delete file | `DELETE /drive/v3/files/{fileId}` |
| Set permissions | `POST /drive/v3/files/{fileId}/permissions` |

### Future Integration Hooks

The service layer exposes integration extension points designed for Phase 2:

```typescript
// Payment integration hook (Phase 2)
interface IPaymentProvider {
  createPaymentRequest(amount: number, description: string): Promise<PaymentLink>;
  verifyPayment(paymentId: string): Promise<PaymentStatus>;
}

// Tax calculation hook (Phase 2)
interface ITaxCalculator {
  calculateGST(amount: number, category: string): Promise<TaxBreakdown>;
}
```

---

## 12. Deployment Architecture

### Production Topology

```
Internet
    │
    ▼
┌──────────────────┐
│   CDN / Reverse  │   (e.g., Cloudflare, Nginx)
│   Proxy + TLS    │   - TLS termination
│   Termination    │   - Static asset caching (web frontend)
└────────┬─────────┘
         │
    ┌────┴──────────────────────────────────────────┐
    │                                               │
    ▼                                               ▼
┌──────────────┐                          ┌────────────────────┐
│  Web Frontend│                          │   API Server       │
│  (Static)    │                          │   Node.js 20       │
│  Served from │                          │   Fastify 4.x      │
│  CDN / Nginx │                          │   Port 3000        │
└──────────────┘                          └────────┬───────────┘
                                                   │
                                          ┌────────▼───────────┐
                                          │   PostgreSQL 15    │
                                          │   (managed or      │
                                          │    self-hosted)    │
                                          └────────────────────┘

Mobile:
  iOS App ──► App Store ──► Users
  Android ──► Play Store ──► Users
  (Both connect to same API server)
```

### Environment Configuration

| Environment | DB | Storage | Log Level | Auth Mode |
|-------------|----|---------|-----------|-----------|
| `development` | Local PostgreSQL | Local filesystem | `debug` | Real Google OAuth |
| `test` | Test PostgreSQL (Docker) | Mock storage | `error` | Mocked auth |
| `production` | Managed PostgreSQL | Google Drive | `info` | Real Google OAuth |

---

## 13. Security Architecture

### Trust Boundaries

```
┌─────────────────────────────────────────────────────────────┐
│  UNTRUSTED ZONE (public internet)                           │
│  Browser, Mobile App, External APIs                        │
└──────────────────────────┬──────────────────────────────────┘
                           │  HTTPS only (TLS 1.2+)
┌──────────────────────────▼──────────────────────────────────┐
│  DMZ (Reverse Proxy / CDN)                                  │
│  TLS termination, DDoS protection, rate limiting            │
└──────────────────────────┬──────────────────────────────────┘
                           │  Internal HTTP
┌──────────────────────────▼──────────────────────────────────┐
│  APPLICATION ZONE (API Server)                              │
│  Authentication + RBAC enforcement                          │
│  Input validation (Zod schemas)                             │
│  Parameterized SQL queries only                             │
└──────────────────────────┬──────────────────────────────────┘
                           │  Connection pooling
┌──────────────────────────▼──────────────────────────────────┐
│  DATA ZONE (Database)                                       │
│  No direct external access                                  │
│  DB user has minimum required privileges                    │
└─────────────────────────────────────────────────────────────┘
```

### Security Controls Summary

| Threat | Control |
|--------|---------|
| Unauthorized access | Google OAuth + JWT in httpOnly cookies |
| Privilege escalation | RBAC preHandler on every protected route |
| Cross-society data leak | society_id scoping on all DB queries |
| XSS | httpOnly cookies; Svelte auto-escaping; CSP header |
| CSRF | SameSite=Strict cookies; CORS whitelist |
| SQL Injection | Parameterized queries only; no string SQL |
| Secrets exposure | All secrets in env vars; Drive tokens AES-256 encrypted |
| Session hijacking | Refresh token rotation; token revocation on logout |
| Brute force | Rate limiting on auth endpoints |
| Insecure dependencies | npm audit in CI; Dependabot alerts |

---

## 14. Non-Functional Architecture

### Performance

- **Pagination** enforced on all list endpoints (max 100 per page)
- **Database indexes** on `society_id`, `transaction_date`, `user_id` columns
- **Connection pooling** via `pg-pool` (min: 2, max: 10 connections)
- **Async file uploads** — Drive uploads run asynchronously; transaction is saved before upload completes

### Observability

- **Structured logging** via Pino (built into Fastify) — JSON format, no PII
- **Health endpoint** `GET /health` returns `{ status: "ok", db: "connected", uptime: N }`
- **Metrics** via `fastify-metrics` → Prometheus compatible endpoint `/metrics`
- **Error tracking** — Unhandled errors logged with correlation ID; future: Sentry integration

### Reliability

- **Drive upload retry** — Failed uploads are retried up to 3 times with exponential backoff
- **Database transactions** — Multi-step operations (create txn + insert document) use DB transactions
- **Graceful shutdown** — SIGTERM handler: drain in-flight requests, close DB pool, close server

---

## 15. Technology Dependency Map

| Dependency | Type | Version | Purpose |
|------------|------|---------|---------|
| SvelteKit | Frontend framework | 2.x | App routing and SSR |
| Capacitor | Mobile bridge | 6.x | iOS/Android native wrapper |
| Tailwind CSS | Styling | 3.x | Utility-first CSS |
| Node.js | Runtime | 20 LTS | Backend JavaScript runtime |
| Fastify | Web framework | 4.x | HTTP server and routing |
| TypeScript | Language | 5.x | Static typing frontend + backend |
| PostgreSQL | Database | 15+ | Primary data store |
| pg / postgres.js | DB client | latest | PostgreSQL connectivity |
| Zod | Validation | 3.x | Runtime schema validation |
| jsonwebtoken | Auth | 9.x | JWT signing/verification |
| Google APIs Node client | Integration | latest | OAuth + Drive API |
| PDFKit / Puppeteer | PDF generation | latest | Report PDF generation |
| Pino | Logging | 8.x | Structured JSON logging |
| Vitest | Testing | latest | Unit + integration tests |
| Playwright | E2E testing | latest | End-to-end browser tests |
| Docker | Dev tooling | latest | Local dev environment (PostgreSQL) |
| yarn | Package manager | 4.x | Monorepo workspace management |
