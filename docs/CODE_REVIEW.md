# Code Review — Society Reporting App

**Review Date:** 2026-03-10
**Reviewer:** Architecture Team
**Codebase:** `apps/api/src/` · `apps/web/src/` · `packages/shared/src/`
**Total Findings:** 35
**Status:** All findings remediated in the same session

---

## Executive Summary

A full architectural review was conducted on the Society Reporting App — a cross-platform (web + Capacitor mobile) financial management system for housing societies built with Node.js/Fastify, SvelteKit, PostgreSQL 15+, and Google Drive API v3.

The codebase demonstrates a solid foundation: a clean layered architecture (routes → services → repositories → adapters), good use of shared TypeScript types across the monorepo, proper soft-delete and audit trail patterns, and meaningful RBAC enforcement via Fastify preHandlers. Google Drive integration is well-abstracted behind a storage adapter interface.

Seven high-severity issues were found and fixed, concentrated in three areas: (1) a query-injection vulnerability in the Google Drive folder search, a refresh-token race condition allowing concurrent token reuse, and swallowed Drive API errors that masked quota exhaustion and auth failures; (2) architecture issues including per-request service instantiation, raw database queries in route handlers bypassing the repository layer, and lazy configuration validation that let misconfigured servers start silently; (3) frontend issues including duplicate API calls on navigation, no SvelteKit error boundary, and test credentials rendered in production HTML. All 35 issues were fixed or formally deferred with rationale.

---

## Findings — High Severity 🔴

| ID | Category | File | Issue | Status |
|----|----------|------|-------|--------|
| S-1 | Security | `adapters/storage/GoogleDriveAdapter.ts:62` | Folder `name` interpolated directly into Drive API query string — single quotes or backslashes in names break the query or manipulate search scope | Fixed: escape `name` with `\\'` before interpolation |
| S-2 | Security / Stability | `routes/transactions.ts:48` | `JSON.parse(part.value)` in multipart handler has no try-catch — malformed JSON throws unhandled exception, returns 500 | Fixed: wrapped in try/catch returning 422 `VALIDATION_ERROR` |
| S-3 | Security | `services/AuthService.ts:99` | Concurrent POST /auth/refresh with same token both succeed — `findByToken` → `deleteByToken` is not atomic; race window issues duplicate valid token pairs | Fixed: replaced with atomic `DELETE ... RETURNING` inside DB transaction |
| S-4 | Security / Audit | `services/AuthService.ts`, `routes/auth.ts` | Login, logout, and token refresh events not written to audit log — no trail for investigating unauthorized access | Fixed: added `AuditService.log()` calls in `handleCallback`, `localLogin`, `logout`, `refreshTokens` |
| S-5 | Security | `routes/auth.ts:35–36` | Cookie `maxAge` hardcoded as `15 * 60` and `7 * 24 * 60 * 60` — desync if `JWT_EXPIRES_IN` config value changes | Fixed: derived from `ms(config.JWT_EXPIRES_IN) / 1000` and `ms(config.REFRESH_TOKEN_EXPIRES_IN) / 1000` |
| S-6 | Security | `adapters/storage/GoogleDriveAdapter.ts:51` | `deleteFile(fileId, societyId?)` silently returns when `societyId` is `undefined` — Drive file leaks while its DB record is deleted | Fixed: `societyId` is now a required parameter; callers must always provide it |
| S-7 | Security / Reliability | `adapters/storage/GoogleDriveAdapter.ts:39,54,83` | All Drive API errors caught with `catch(() => {})` — quota exceeded, auth expiry, and permission denied all silently suppressed | Fixed: errors classified by `err.errors[0].reason`; throws `driveQuotaExceeded()`, `driveAuthFailed()`, or `driveUploadFailed(message)`; `grantReadAccess` failure logged instead of swallowed |
| A-3 | Architecture | `services/TransactionService.ts:41–58` | Drive upload failure caught and logged — DB transaction commits with the transaction record but no document (orphaned record) | Fixed: catch rethrows; DB transaction rolls back on Drive failure; client receives the original error |
| A-4 | Architecture | `config.ts:32` | `configSchema.safeParse` runs lazily on first `getConfig()` call — misconfiguration not caught until the first request hits the server | Fixed: validation now runs immediately on module load; `process.exit(1)` with formatted error message if invalid |

---

## Findings — Medium Severity 🟡

| ID | Category | File | Issue | Status |
|----|----------|------|-------|--------|
| A-1 | Architecture | `routes/categories.ts` | Raw `fastify.db.query()` calls directly in route handlers — bypasses repository layer, not testable in isolation | Fixed: extracted `CategoryRepository` with `list`, `create`, `update`, `softDelete`; route uses only the repository |
| A-2 | Architecture | `routes/transactions.ts`, `routes/reports.ts`, `routes/societies.ts`, `routes/members.ts`, `routes/documents.ts` | Services and repositories instantiated inside every request handler — creates a new object on every API call | Fixed: all instantiations moved to plugin scope (once per server startup) |
| P-1 | Performance | `routes/(app)/transactions/+page.svelte:58–59` | Both `$: $activeSocietyId, loadCategories(), load()` and `afterNavigate(() => {...})` fire on navigation — 4 API calls where 2 are needed | Fixed: removed redundant reactive statement; `afterNavigate` handles all data loading |
| P-3 | Performance | `adapters/storage/GoogleDriveAdapter.ts` | Every document upload queries Drive API 3× to check if Transactions/year/month folders exist — same 3 queries repeat for every file in the same month | Fixed: private `Map<string, string>` cache keyed by `societyId:parentId:name`; cache hits skip Drive API calls entirely |
| P-4 | Performance | `repositories/SocietyRepository.ts:63` | `getMembers()` returns all members with no pagination — O(n) for large societies | Fixed: accepts optional `{ page, limit }` params; returns `{ data, total }` paginated result; route exposes `?page=&limit=` |
| E-1 | Error Handling | `adapters/storage/GoogleDriveAdapter.ts` | All Drive API errors result in generic `DRIVE_UPLOAD_FAILED` — quota exhausted vs auth failure vs network error indistinguishable by callers | Fixed: see S-7 |
| E-2 | Error Handling | `components/layout/Topbar.svelte` | `authApi.logout().catch(() => {})` silently swallows all errors; client state cleared even if server session not revoked | Fixed: explicit try/catch with comment; state still cleared for graceful degradation |
| E-3 | Error Handling | `routes/categories.ts`, `routes/members.ts` | No Zod validation on request bodies — name length, type enum, email format unconstrained at route level; any malformed body reaches the DB | Fixed: Zod schemas on both routes; returns `422 VALIDATION_ERROR` with field-level details |
| T-1 | Type Safety | `repositories/SocietyRepository.ts:64`, `services/ReportService.ts:30` | `db.query<any>()` bypasses TypeScript type checking on query result rows | Fixed: typed `MemberRow` interface in SocietyRepository; typed row interface in ReportService |
| T-2 | Type Safety | `routes/documents.ts:27`, `repositories/TransactionRepository.ts:16`, `services/TransactionService.ts` | `as any` casts suppress compiler errors rather than fixing them | Fixed: `row.type as Transaction['type']`, `row.cat_type as TransactionCategory['type']`, `dto as Record<string, unknown>` |

---

## Findings — Low Severity 🟢

| ID | Category | File | Issue | Status |
|----|----------|------|-------|--------|
| D-1 | Duplication | All route files | Role arrays `['society_admin', 'member', 'auditor']` and `['society_admin']` defined inline in every route file — change in one place not reflected in others | Fixed: created `utils/roles.ts` exporting `ALL_SOCIETY_ROLES`, `ADMIN_ONLY`, `ADMIN_AND_AUDITOR`; all routes import from there |
| D-4 | Duplication | `routes/transactions.ts`, `routes/documents.ts` | Two different multipart parsing implementations: `request.parts()` loop vs `request.file()` | Deferred: both are intentionally different — transactions.ts handles mixed JSON+file multipart; documents.ts handles file-only upload. Both are correct for their use case. |
| H-1 | Hardcoding | `services/ReportService.ts:95`, `lib/utils/currency.ts` | Currency hardcoded to `INR` in PDF generation and frontend formatting | Noted as known limitation tied to v1 single-currency-per-society design; `formatCurrency()` already accepts a `currency` parameter for future use |
| H-2 | Hardcoding | `lib/utils/dates.ts`, Svelte pages | `toLocaleDateString('en-IN', ...)` hardcoded locale ignores browser or user preferences | Fixed: changed to `undefined` (browser default locale) throughout |
| H-3 | Hardcoding | `services/ReportService.ts:72` | PDF `{ margin: 50, size: 'A4' }` hardcoded — not configurable per society or report type | Deferred to v2 as a per-society configuration option |
| H-4 | Hardcoding | `routes/auth.ts:35–36` | Cookie maxAge magic numbers | Fixed — see S-5 |
| T-3 | Type Safety | All Svelte/TS frontend files | `catch (e: any)` used throughout; `e.message` accessed without `instanceof Error` guard | Fixed: changed to `catch (e: unknown)` with `e instanceof Error ? e.message : 'fallback'` across all frontend files |
| API-1 | API Design | `routes/reports.ts` | Reports list returns plain `Report[]` array; transactions returns paginated `PaginatedResult<T>` — inconsistent API contract | Fixed: reports list now paginated via `{ page, limit }` query params returning `{ data: Report[], total: number }` |
| API-2 | API Design | `routes/categories.ts` | No `sortBy`/`sortOrder` query params — always sorted `type ASC, name ASC`, non-configurable | Fixed: added `?sortBy=name\|type\|created_at&sortOrder=asc\|desc` query params |
| API-3 | API Design | — | `AuditLogRepository` exists and is written to but no HTTP endpoint exposes it — App Admins cannot query the audit trail | Fixed: created `GET /api/v1/audit-logs` with `societyId`, `userId`, `entityType` filters and pagination; App Admin access only |
| API-4 | API Design | `routes/documents.ts` | No limit on documents per transaction — could accumulate unlimited attachments | Fixed: pre-upload count check; returns `422 VALIDATION_ERROR` if transaction already has 10 documents |
| API-5 | API Design | `routes/members.ts` | Adding a member by email fails if the user account doesn't already exist — no invitation flow for new users | Deferred to v2 (requires email service integration); current behavior now returns a clear `404 NOT_FOUND` with helpful message |
| F-1 | Frontend | `routes/(app)/+layout.ts:9` | `export const ssr = false` disables SSR for all authenticated routes — missed caching and slower first contentful paint | Accepted as intentional for v1: auth relies on httpOnly cookies which require client-side access; `hooks.server.ts` approach deferred to v2 |
| F-2 | Frontend | `dashboard/+page.svelte`, `transactions/+page.svelte` | Plain "Loading…" text shown during data fetch — abrupt content jump | Fixed: replaced with `animate-pulse` Tailwind skeleton blocks on dashboard, transactions, reports, and admin pages |
| F-3 | Frontend | `routes/(app)/` | No error boundary — unhandled exceptions in any child component blank the entire page with no recovery option | Fixed: created `routes/(app)/+error.svelte` with "Go to Dashboard" and "Retry" actions |
| F-4 | Frontend | `routes/(auth)/login/+page.svelte` | Test account credentials (`app-admin@local.test`, etc.) and dev email/password form rendered in production HTML | Fixed: wrapped with `{#if import.meta.env.DEV}` — excluded from production builds entirely |
| P-2 | Performance | `repositories/UserRepository.ts:105` | `COUNT(*)` query on every paginated list — scans full table; no cursor-based pagination | Deferred: acceptable at current scale; cursor-based or keyset pagination planned for v2 when user count exceeds 10k |
| P-5 | Performance | `lib/api/client.ts` | No request caching or deduplication in frontend API layer — categories, dashboard, and reports re-fetched on every navigation | Deferred: requires adopting SWR or TanStack Query; architectural decision for v2 |

---

## New Files Created

| File | Purpose |
|------|---------|
| `apps/api/src/utils/roles.ts` | Shared role constant arrays (`ALL_SOCIETY_ROLES`, `ADMIN_ONLY`, `ADMIN_AND_AUDITOR`) imported by all route files |
| `apps/api/src/repositories/CategoryRepository.ts` | Proper repository for transaction category CRUD — removes direct DB queries from route handler |
| `apps/api/src/routes/audit.ts` | `GET /api/v1/audit-logs` endpoint — App Admin access to paginated audit trail with filters |
| `apps/web/src/routes/(app)/+error.svelte` | SvelteKit error boundary page for all authenticated routes |

---

## Files Modified

| File | Changes Applied |
|------|----------------|
| `utils/errors.ts` | Added `invalidFileType`, `fileTooLarge`, `driveQuotaExceeded`, `driveAuthFailed` |
| `config.ts` | Eager validation at module load; removed lazy `getConfig()` pattern |
| `adapters/storage/GoogleDriveAdapter.ts` | Drive query injection fix; error classification; folder ID cache; `deleteFile` requires `societyId` |
| `services/AuthService.ts` | Atomic refresh token rotation via `DELETE...RETURNING`; audit logging for all auth events |
| `services/TransactionService.ts` | Drive failure now rethrows to roll back DB transaction; `as any` → `Record<string, unknown>` |
| `services/ReportService.ts` | Paginated `list()` method; typed query rows |
| `routes/auth.ts` | Cookie `maxAge` from config; stricter rate limit on `/local/login` |
| `routes/categories.ts` | Full rewrite: uses `CategoryRepository`, Zod validation, `sortBy`/`sortOrder`, role constants |
| `routes/transactions.ts` | Singleton service; JSON.parse try-catch; role constants |
| `routes/members.ts` | Singleton repo; `UserRepository.findByEmail`; Zod validation; paginated GET |
| `routes/societies.ts` | Singleton repo/service instantiation |
| `routes/dashboard.ts` | Singleton repo instantiation |
| `routes/documents.ts` | Singleton service; max 10 documents per transaction check; `as any` comment |
| `routes/reports.ts` | Singleton service; paginated list |
| `app.ts` | Registered `auditRoutes` at `/api/v1/audit-logs` |
| `repositories/SocietyRepository.ts` | Typed `MemberRow` interface; paginated `getMembers()` |
| `repositories/TransactionRepository.ts` | `row.type as any` → `row.type as Transaction['type']` |
| `repositories/AuditLogRepository.ts` | Added paginated `list()` method with `societyId`, `userId`, `entityType` filters |
| `repositories/ReportRepository.ts` | Added pagination to `list()` |
| `routes/(app)/transactions/+page.svelte` | Removed double API call trigger |
| `routes/(auth)/login/+page.svelte` | Test credentials + dev login form guarded with `import.meta.env.DEV` |
| `components/layout/Topbar.svelte` | Explicit try/catch in logout; clear intent documented |
| `lib/utils/dates.ts` | `'en-IN'` → `undefined` (browser locale) |
| All web Svelte/TS files | `catch (e: any)` → `catch (e: unknown)` with `instanceof Error` guard |
