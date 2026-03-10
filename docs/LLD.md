# Society Reporting App — Low-Level Design (LLD)

**Version:** 1.1.0
**Date:** 2026-03-10
**Status:** Draft

---

## Table of Contents

1. [Database Schema (PostgreSQL DDL)](#1-database-schema-postgresql-ddl)
2. [TypeScript Types & Interfaces](#2-typescript-types--interfaces)
3. [Adapter Interfaces](#3-adapter-interfaces)
4. [REST API Endpoints](#4-rest-api-endpoints)
5. [Frontend Component Structure](#5-frontend-component-structure)
6. [Backend Project Structure](#6-backend-project-structure)
7. [Google Drive Folder Structure](#7-google-drive-folder-structure)
8. [Error Handling & Response Format](#8-error-handling--response-format)
9. [Configuration Schema](#9-configuration-schema)

---

## 1. Database Schema (PostgreSQL DDL)

### Extensions

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";  -- gen_random_uuid()
```

### Table: users

```sql
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  google_id       VARCHAR(255) UNIQUE,              -- NULL for local (password-only) accounts
  email           VARCHAR(320) NOT NULL UNIQUE,
  name            VARCHAR(255) NOT NULL,
  avatar_url      TEXT,
  password_hash   TEXT,                             -- bcryptjs hash; NULL for Google-only accounts
  is_app_admin    BOOLEAN NOT NULL DEFAULT FALSE,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_google_id ON users(google_id);
CREATE INDEX idx_users_email ON users(email);
```

### Table: societies

```sql
CREATE TABLE societies (
  id                                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                                  VARCHAR(255) NOT NULL,
  registration_number                   VARCHAR(100),
  address                               TEXT,
  google_account_email                  VARCHAR(320),
  google_drive_root_folder_id           VARCHAR(255),
  google_drive_refresh_token_encrypted  TEXT,           -- AES-256 encrypted
  is_active                             BOOLEAN NOT NULL DEFAULT TRUE,
  created_at                            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Table: user_society_roles

```sql
CREATE TYPE society_role AS ENUM ('society_admin', 'member', 'auditor');

CREATE TABLE user_society_roles (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  society_id  UUID NOT NULL REFERENCES societies(id) ON DELETE CASCADE,
  role        society_role NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_user_society UNIQUE (user_id, society_id)
);

CREATE INDEX idx_usr_user_id     ON user_society_roles(user_id);
CREATE INDEX idx_usr_society_id  ON user_society_roles(society_id);
```

### Table: transaction_categories

```sql
CREATE TYPE transaction_type AS ENUM ('income', 'expense', 'transfer');

CREATE TABLE transaction_categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id  UUID NOT NULL REFERENCES societies(id) ON DELETE CASCADE,
  name        VARCHAR(100) NOT NULL,
  type        transaction_type NOT NULL,  -- 'income' or 'expense' (transfer has no category)
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_category_name_society UNIQUE (society_id, name)
);

CREATE INDEX idx_categories_society_id ON transaction_categories(society_id);
```

### Table: transactions

```sql
CREATE TABLE transactions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id          UUID NOT NULL REFERENCES societies(id) ON DELETE CASCADE,
  created_by_user_id  UUID NOT NULL REFERENCES users(id),
  category_id         UUID REFERENCES transaction_categories(id),
  type                transaction_type NOT NULL,
  amount              DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
  description         TEXT NOT NULL,
  reference_number    VARCHAR(100),
  transaction_date    DATE NOT NULL,
  deleted_at          TIMESTAMPTZ,   -- soft delete
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_txn_society_id       ON transactions(society_id);
CREATE INDEX idx_txn_transaction_date ON transactions(transaction_date);
CREATE INDEX idx_txn_category_id      ON transactions(category_id);
CREATE INDEX idx_txn_type             ON transactions(type);
CREATE INDEX idx_txn_deleted_at       ON transactions(deleted_at) WHERE deleted_at IS NULL;
```

### Table: documents

```sql
CREATE TABLE documents (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id      UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  society_id          UUID NOT NULL REFERENCES societies(id) ON DELETE CASCADE,
  drive_file_id       VARCHAR(255) NOT NULL,
  drive_web_view_link TEXT NOT NULL,
  file_name           VARCHAR(500) NOT NULL,
  mime_type           VARCHAR(100) NOT NULL,
  file_size_bytes     BIGINT,
  uploaded_by_user_id UUID NOT NULL REFERENCES users(id),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_docs_transaction_id ON documents(transaction_id);
CREATE INDEX idx_docs_society_id     ON documents(society_id);
```

### Table: reports

```sql
CREATE TYPE report_type AS ENUM ('income_statement', 'balance_sheet', 'cash_flow');

CREATE TABLE reports (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id            UUID NOT NULL REFERENCES societies(id) ON DELETE CASCADE,
  generated_by_user_id  UUID NOT NULL REFERENCES users(id),
  type                  report_type NOT NULL,
  period_start          DATE NOT NULL,
  period_end            DATE NOT NULL,
  drive_file_id         VARCHAR(255) NOT NULL,
  drive_web_view_link   TEXT NOT NULL,
  filters_json          JSONB DEFAULT '{}',
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reports_society_id   ON reports(society_id);
CREATE INDEX idx_reports_type         ON reports(type);
CREATE INDEX idx_reports_period_start ON reports(period_start);
```

### Table: audit_logs

```sql
CREATE TABLE audit_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id      UUID REFERENCES societies(id),
  user_id         UUID REFERENCES users(id),
  action          VARCHAR(50) NOT NULL,   -- 'CREATE', 'UPDATE', 'DELETE'
  entity_type     VARCHAR(100) NOT NULL,  -- 'transaction', 'document', 'report', etc.
  entity_id       UUID NOT NULL,
  old_values_json JSONB,
  new_values_json JSONB,
  ip_address      INET,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_society_id  ON audit_logs(society_id);
CREATE INDEX idx_audit_user_id     ON audit_logs(user_id);
CREATE INDEX idx_audit_entity_id   ON audit_logs(entity_id);
CREATE INDEX idx_audit_created_at  ON audit_logs(created_at);
```

### Table: sessions

```sql
CREATE TABLE sessions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(255) NOT NULL UNIQUE,   -- SHA-256 hash of refresh token
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sessions_user_id    ON sessions(user_id);
CREATE INDEX idx_sessions_token_hash ON sessions(token_hash);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);
```

### Trigger: updated_at Auto-Update

```sql
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_societies_updated_at
  BEFORE UPDATE ON societies
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

---

## 2. TypeScript Types & Interfaces

### Shared Types (`packages/shared/src/types.ts`)

```typescript
// ─── Enums ───────────────────────────────────────────────────────────────────

export type SocietyRole = 'society_admin' | 'member' | 'auditor';
export type TransactionType = 'income' | 'expense' | 'transfer';
export type ReportType = 'income_statement' | 'balance_sheet' | 'cash_flow';
export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE';

// ─── Domain Models ───────────────────────────────────────────────────────────

export interface User {
  id: string;
  googleId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  isAppAdmin: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Society {
  id: string;
  name: string;
  registrationNumber: string | null;
  address: string | null;
  googleAccountEmail: string | null;
  googleDriveRootFolderId: string | null;
  isDriveLinked: boolean;  // derived: !!googleDriveRootFolderId
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserSocietyRole {
  id: string;
  userId: string;
  societyId: string;
  role: SocietyRole;
  createdAt: string;
  user?: User;
  society?: Society;
}

export interface TransactionCategory {
  id: string;
  societyId: string;
  name: string;
  type: 'income' | 'expense';
  isActive: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  societyId: string;
  createdByUserId: string;
  categoryId: string | null;
  type: TransactionType;
  amount: string;            // DECIMAL stored as string to avoid float precision issues
  description: string;
  referenceNumber: string | null;
  transactionDate: string;   // ISO date string 'YYYY-MM-DD'
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  // expanded relations (when included)
  category?: TransactionCategory;
  createdBy?: Pick<User, 'id' | 'name' | 'email'>;
  documents?: Document[];
}

export interface Document {
  id: string;
  transactionId: string;
  societyId: string;
  driveFileId: string;
  driveWebViewLink: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number | null;
  uploadedByUserId: string;
  createdAt: string;
}

export interface Report {
  id: string;
  societyId: string;
  generatedByUserId: string;
  type: ReportType;
  periodStart: string;
  periodEnd: string;
  driveFileId: string;
  driveWebViewLink: string;
  filtersJson: Record<string, unknown>;
  createdAt: string;
  generatedBy?: Pick<User, 'id' | 'name'>;
}

export interface AuditLog {
  id: string;
  societyId: string | null;
  userId: string | null;
  action: AuditAction;
  entityType: string;
  entityId: string;
  oldValuesJson: Record<string, unknown> | null;
  newValuesJson: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
}

// ─── API DTOs ────────────────────────────────────────────────────────────────

export interface CreateTransactionDto {
  type: TransactionType;
  amount: number;
  description: string;
  transactionDate: string;    // 'YYYY-MM-DD'
  categoryId?: string;
  referenceNumber?: string;
}

export interface UpdateTransactionDto {
  type?: TransactionType;
  amount?: number;
  description?: string;
  transactionDate?: string;
  categoryId?: string | null;
  referenceNumber?: string | null;
}

export interface TransactionFilters {
  type?: TransactionType;
  categoryId?: string;
  dateFrom?: string;
  dateTo?: string;
  minAmount?: number;
  maxAmount?: number;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface GenerateReportDto {
  type: ReportType;
  periodStart: string;
  periodEnd: string;
}

export interface DashboardSummary {
  period: { start: string; end: string };
  totalIncome: string;
  totalExpenses: string;
  netBalance: string;
  transactionCount: number;
  recentTransactions: Transaction[];
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface JwtPayload {
  sub: string;           // user.id
  isAppAdmin: boolean;
  iat: number;
  exp: number;
}

export interface AuthResponse {
  user: User;
  societies: Array<UserSocietyRole & { society: Society }>;
}
```

---

## 3. Adapter Interfaces

### Database Adapter

```typescript
// apps/api/src/adapters/db/IDbAdapter.ts

export interface QueryOptions {
  text: string;
  values?: unknown[];
}

export interface IDbAdapter {
  /** Execute a query returning multiple rows */
  query<T extends Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<T[]>;

  /** Execute a query returning at most one row */
  queryOne<T extends Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<T | null>;

  /** Execute a query and return the row count affected */
  execute(sql: string, params?: unknown[]): Promise<number>;

  /** Run multiple operations in a database transaction */
  transaction<T>(
    fn: (trx: IDbAdapter) => Promise<T>
  ): Promise<T>;

  /** Close the database connection pool */
  close(): Promise<void>;
}
```

### PostgreSQL Adapter (implementation)

```typescript
// apps/api/src/adapters/db/PostgresAdapter.ts
import { Pool } from 'pg';
import type { IDbAdapter } from './IDbAdapter';
import type { AppConfig } from '../../config';

export class PostgresAdapter implements IDbAdapter {
  private pool: Pool;

  constructor(config: AppConfig) {
    this.pool = new Pool({
      connectionString: config.DATABASE_URL,
      min: 2,
      max: 10,
      idleTimeoutMillis: 30_000,
    });
  }

  async query<T extends Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<T[]> {
    const result = await this.pool.query(sql, params);
    return result.rows as T[];
  }

  async queryOne<T extends Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<T | null> {
    const rows = await this.query<T>(sql, params);
    return rows[0] ?? null;
  }

  async execute(sql: string, params?: unknown[]): Promise<number> {
    const result = await this.pool.query(sql, params);
    return result.rowCount ?? 0;
  }

  async transaction<T>(fn: (trx: IDbAdapter) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const trxAdapter = new PostgresClientAdapter(client);
      const result = await fn(trxAdapter);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
```

### File Storage Adapter

```typescript
// apps/api/src/adapters/storage/IStorageAdapter.ts

export interface UploadOptions {
  societyId: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  parentFolderId?: string;
  description?: string;
}

export interface UploadResult {
  fileId: string;
  webViewLink: string;
  webContentLink?: string;
}

export interface FolderResult {
  folderId: string;
  webViewLink?: string;
}

export interface IStorageAdapter {
  /** Upload a file and return its storage ID and access URL */
  uploadFile(options: UploadOptions): Promise<UploadResult>;

  /** Get a publicly accessible or authenticated URL for a file */
  getFileUrl(fileId: string): Promise<string>;

  /** Delete a file by its storage ID */
  deleteFile(fileId: string): Promise<void>;

  /** Create a folder (idempotent — return existing if already exists) */
  createFolder(
    name: string,
    parentFolderId?: string,
    societyId?: string
  ): Promise<FolderResult>;

  /** Grant read access to a specific Google account email */
  grantReadAccess(fileId: string, email: string): Promise<void>;

  /** Check adapter health / connectivity */
  healthCheck(): Promise<boolean>;
}
```

### Google Drive Adapter (key methods)

```typescript
// apps/api/src/adapters/storage/GoogleDriveAdapter.ts
import { google } from 'googleapis';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import type { IStorageAdapter, UploadOptions, UploadResult } from './IStorageAdapter';

export class GoogleDriveAdapter implements IStorageAdapter {
  constructor(
    private readonly clientId: string,
    private readonly clientSecret: string,
    private readonly encryptionKey: string,
    private readonly dbAdapter: IDbAdapter
  ) {}

  private async getOAuthClient(societyId: string) {
    const society = await this.dbAdapter.queryOne<{ google_drive_refresh_token_encrypted: string }>(
      'SELECT google_drive_refresh_token_encrypted FROM societies WHERE id = $1',
      [societyId]
    );
    if (!society?.google_drive_refresh_token_encrypted) {
      throw new Error(`Society ${societyId} has no linked Google Drive`);
    }
    const refreshToken = this.decrypt(society.google_drive_refresh_token_encrypted);
    const oauth2Client = new google.auth.OAuth2(this.clientId, this.clientSecret);
    oauth2Client.setCredentials({ refresh_token: refreshToken });
    return oauth2Client;
  }

  async uploadFile(options: UploadOptions): Promise<UploadResult> {
    const auth = await this.getOAuthClient(options.societyId);
    const drive = google.drive({ version: 'v3', auth });
    const { data } = await drive.files.create({
      requestBody: {
        name: options.fileName,
        parents: options.parentFolderId ? [options.parentFolderId] : [],
        description: options.description,
      },
      media: {
        mimeType: options.mimeType,
        body: options.buffer,
      },
      fields: 'id,webViewLink,webContentLink',
    });
    return {
      fileId: data.id!,
      webViewLink: data.webViewLink!,
      webContentLink: data.webContentLink ?? undefined,
    };
  }

  private encrypt(text: string): string {
    const iv = randomBytes(16);
    const cipher = createCipheriv('aes-256-cbc', Buffer.from(this.encryptionKey, 'hex'), iv);
    const encrypted = Buffer.concat([cipher.update(text), cipher.final()]);
    return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
  }

  private decrypt(encrypted: string): string {
    const [ivHex, encryptedHex] = encrypted.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = createDecipheriv('aes-256-cbc', Buffer.from(this.encryptionKey, 'hex'), iv);
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString();
  }
}
```

---

## 4. REST API Endpoints

### Base URL: `/api/v1`

### Standard Response Envelope

```typescript
// Success — single object
{ "success": true, "data": <object> }

// Success — paginated list (PaginatedResult nested inside data)
{
  "success": true,
  "data": {
    "data": <T[]>,
    "pagination": { "total": N, "page": N, "limit": N, "totalPages": N }
  }
}

// Error
{ "success": false, "error": { "code": "ERROR_CODE", "message": "Human-readable message", "details": {} } }
```

> **Note:** Paginated responses return a `PaginatedResult<T>` object as the `data` value. Clients must read `response.data.data` for the item array and `response.data.pagination` for page metadata.

---

### 4.1 Authentication

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/auth/google` | None | Redirect to Google OAuth consent screen |
| `GET` | `/auth/google/callback` | None | Handle OAuth callback, issue JWT cookies |
| `POST` | `/auth/local/login` | None | Email + password login (development only; `403` in `NODE_ENV=production`) |
| `POST` | `/auth/refresh` | Cookie (refresh) | Rotate refresh token, issue new access token |
| `POST` | `/auth/logout` | Cookie (access) | Revoke session, clear cookies |
| `GET` | `/auth/me` | JWT | Return current user + societies |

**POST /auth/local/login — Request Body:**
```json
{ "email": "society-admin@local.test", "password": "Test@1234" }
```
**Response:** Same as Google OAuth callback — sets `access_token` and `refresh_token` httpOnly cookies and returns `AuthResponse`.

**GET /auth/me — Response:**
```json
{
  "success": true,
  "data": {
    "user": { "id": "...", "email": "...", "name": "...", "isAppAdmin": false },
    "societies": [
      { "society": { "id": "...", "name": "Sunshine CHS" }, "role": "society_admin" }
    ]
  }
}
```

---

### 4.2 Users (App Admin only)

| Method | Path | Auth | Roles | Description |
|--------|------|------|-------|-------------|
| `GET` | `/users` | JWT | App Admin | List all users (paginated) |
| `GET` | `/users/:userId` | JWT | App Admin | Get single user |
| `PATCH` | `/users/:userId` | JWT | App Admin | Update user (name, isActive) |
| `DELETE` | `/users/:userId` | JWT | App Admin | Deactivate user (soft) |

**GET /users — Query Params:** `?page=1&limit=25&search=email@example.com&isActive=true`

---

### 4.3 Societies

| Method | Path | Auth | Roles | Description |
|--------|------|------|-------|-------------|
| `POST` | `/societies` | JWT | App Admin | Create new society |
| `GET` | `/societies/:societyId` | JWT | Any member | Get society details |
| `PATCH` | `/societies/:societyId` | JWT | Society Admin | Update society details |
| `GET` | `/societies/:societyId/drive/auth-url` | JWT | Society Admin | Get Google Drive OAuth URL for linking |
| `POST` | `/societies/:societyId/drive/callback` | JWT | Society Admin | Exchange code, save encrypted Drive token |

**POST /societies — Request Body:**
```json
{
  "name": "Sunshine Heights CHS",
  "registrationNumber": "MH/123/2020",
  "address": "Plot 42, Andheri East, Mumbai 400069"
}
```

---

### 4.4 Society Members

| Method | Path | Auth | Roles | Description |
|--------|------|------|-------|-------------|
| `GET` | `/societies/:societyId/members` | JWT | Society Admin, Auditor | List all members with roles |
| `POST` | `/societies/:societyId/members` | JWT | Society Admin | Add user to society by email |
| `PATCH` | `/societies/:societyId/members/:userId` | JWT | Society Admin | Change member's role |
| `DELETE` | `/societies/:societyId/members/:userId` | JWT | Society Admin | Remove member from society |

**POST /societies/:societyId/members — Request Body:**
```json
{
  "email": "resident@example.com",
  "role": "member"
}
```

---

### 4.5 Transaction Categories

| Method | Path | Auth | Roles | Description |
|--------|------|------|-------|-------------|
| `GET` | `/societies/:societyId/categories` | JWT | All members | List categories |
| `POST` | `/societies/:societyId/categories` | JWT | Society Admin | Create category |
| `PATCH` | `/societies/:societyId/categories/:catId` | JWT | Society Admin | Update category |
| `DELETE` | `/societies/:societyId/categories/:catId` | JWT | Society Admin | Deactivate category |

**POST /societies/:societyId/categories — Request Body:**
```json
{ "name": "Monthly Maintenance", "type": "income" }
```

---

### 4.6 Transactions

| Method | Path | Auth | Roles | Description |
|--------|------|------|-------|-------------|
| `GET` | `/societies/:societyId/transactions` | JWT | All members | List transactions (filtered, paginated) |
| `POST` | `/societies/:societyId/transactions` | JWT | Society Admin | Create transaction |
| `GET` | `/societies/:societyId/transactions/:txId` | JWT | All members | Get transaction detail |
| `PATCH` | `/societies/:societyId/transactions/:txId` | JWT | Society Admin | Update transaction |
| `DELETE` | `/societies/:societyId/transactions/:txId` | JWT | Society Admin | Soft-delete transaction |

**GET /societies/:societyId/transactions — Query Params:**
```
?type=income
&categoryId=uuid
&dateFrom=2026-01-01
&dateTo=2026-03-31
&minAmount=100
&maxAmount=50000
&search=maintenance
&page=1
&limit=25
```

**POST /societies/:societyId/transactions — Request Body:**

Accepts either `application/json` (no file) or `multipart/form-data` (with receipt file).

JSON body:
```json
{
  "type": "income",
  "amount": 15000.00,
  "description": "Monthly maintenance fee - Unit 4B",
  "transactionDate": "2026-03-05",
  "categoryId": "uuid-of-category",
  "referenceNumber": "REC-2026-0305-001"
}
```

Multipart fields: same JSON fields as individual form fields, plus an optional `file` binary part (max 10MB).

**GET /societies/:societyId/transactions/:txId — Response:**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "type": "income",
    "amount": "15000.00",
    "description": "Monthly maintenance fee - Unit 4B",
    "transactionDate": "2026-03-05",
    "category": { "id": "...", "name": "Monthly Maintenance", "type": "income" },
    "createdBy": { "id": "...", "name": "Sunita Kapoor" },
    "documents": [
      {
        "id": "...",
        "fileName": "receipt-march-4B.jpg",
        "driveWebViewLink": "https://drive.google.com/...",
        "mimeType": "image/jpeg"
      }
    ],
    "createdAt": "2026-03-05T10:30:00Z",
    "updatedAt": "2026-03-05T10:30:00Z"
  }
}
```

---

### 4.7 Documents

| Method | Path | Auth | Roles | Description |
|--------|------|------|-------|-------------|
| `POST` | `/societies/:societyId/transactions/:txId/documents` | JWT | Society Admin | Upload document (multipart) |
| `GET` | `/societies/:societyId/documents/:docId` | JWT | Society Admin, Auditor | Get document metadata + Drive URL |
| `DELETE` | `/societies/:societyId/documents/:docId` | JWT | Society Admin | Delete document (Drive + DB) |

**POST /societies/:societyId/transactions/:txId/documents**
- Content-Type: `multipart/form-data`
- Field: `file` (binary)
- Max file size: 10MB
- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`, `text/csv`

---

### 4.8 Reports

| Method | Path | Auth | Roles | Description |
|--------|------|------|-------|-------------|
| `POST` | `/societies/:societyId/reports/generate` | JWT | Society Admin | Generate report PDF + save to Drive |
| `GET` | `/societies/:societyId/reports` | JWT | Society Admin, Auditor, Member | List generated reports |
| `GET` | `/societies/:societyId/reports/:reportId` | JWT | Society Admin, Auditor, Member | Get report metadata + Drive link |

**POST /societies/:societyId/reports/generate — Request Body:**
```json
{
  "type": "income_statement",
  "periodStart": "2026-01-01",
  "periodEnd": "2026-03-31"
}
```

**POST /societies/:societyId/reports/generate — Response:**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "type": "income_statement",
    "periodStart": "2026-01-01",
    "periodEnd": "2026-03-31",
    "driveWebViewLink": "https://drive.google.com/file/d/.../view",
    "createdAt": "2026-03-10T14:00:00Z"
  }
}
```

---

### 4.9 Dashboard

| Method | Path | Auth | Roles | Description |
|--------|------|------|-------|-------------|
| `GET` | `/societies/:societyId/dashboard` | JWT | All members | Get summary stats for selected period |

**GET /societies/:societyId/dashboard — Query Params:**
```
?period=current_month     (current_month | last_month | current_quarter | current_year | custom)
&dateFrom=2026-01-01      (required if period=custom)
&dateTo=2026-03-31        (required if period=custom)
```

**Response:**
```json
{
  "success": true,
  "data": {
    "period": { "start": "2026-03-01", "end": "2026-03-31" },
    "totalIncome": "125000.00",
    "totalExpenses": "87500.00",
    "netBalance": "37500.00",
    "transactionCount": 23,
    "incomeByCategory": [
      { "categoryName": "Monthly Maintenance", "total": "120000.00" }
    ],
    "expenseByCategory": [
      { "categoryName": "Security", "total": "35000.00" },
      { "categoryName": "Electricity", "total": "22500.00" }
    ],
    "recentTransactions": [/* last 5 transactions */]
  }
}
```

---

## 5. Frontend Component Structure

```
apps/web/
├── src/
│   ├── app.html                      # HTML shell
│   ├── app.css                       # Tailwind base imports
│   │
│   ├── routes/
│   │   ├── (auth)/
│   │   │   └── login/
│   │   │       └── +page.svelte      # Google Sign-In button, redirect if authed
│   │   │
│   │   └── (app)/
│   │       ├── +layout.ts            # Auth guard: fetch /auth/me, redirect if 401
│   │       ├── +layout.svelte        # Sidebar + Topbar shell
│   │       │
│   │       ├── dashboard/
│   │       │   ├── +page.ts          # Load dashboard data for active society
│   │       │   └── +page.svelte      # SummaryCards + DateFilter + RecentTxns
│   │       │
│   │       ├── transactions/
│   │       │   ├── +page.ts          # Load paginated transactions
│   │       │   ├── +page.svelte      # FilterBar + TransactionTable + FAB (admin)
│   │       │   └── [id]/
│   │       │       ├── +page.ts      # Load single transaction
│   │       │       └── +page.svelte  # Transaction detail + DocumentList
│   │       │
│   │       ├── reports/
│   │       │   ├── +page.ts          # Load reports list
│   │       │   └── +page.svelte      # ReportList + GenerateReportButton (admin)
│   │       │
│   │       ├── society/
│   │       │   ├── members/
│   │       │   │   ├── +page.ts      # Load members list
│   │       │   │   └── +page.svelte  # MemberTable + AddMemberModal [admin]
│   │       │   ├── categories/
│   │       │   │   ├── +page.ts
│   │       │   │   └── +page.svelte  # CategoryList + CategoryForm [admin]
│   │       │   └── settings/
│   │       │       ├── +page.ts
│   │       │       └── +page.svelte  # Society profile + Drive link status [admin]
│   │       │
│   │       └── admin/
│   │           └── users/
│   │               ├── +page.ts      # Load all users
│   │               └── +page.svelte  # UserTable + RoleManager [app admin]
│   │
│   └── lib/
│       ├── stores/
│       │   ├── auth.ts               # { user, loading } + login/logout actions
│       │   ├── society.ts            # { activeSociety, societies, userRole } + switch()
│       │   └── ui.ts                 # { toasts, globalLoading } + toast helpers
│       │
│       ├── api/
│       │   ├── client.ts             # Base fetch with auth cookie + error handling
│       │   ├── auth.ts               # fetchMe(), logout()
│       │   ├── transactions.ts       # listTransactions(), createTransaction(), etc.
│       │   ├── categories.ts
│       │   ├── documents.ts          # uploadDocument(), deleteDocument()
│       │   ├── reports.ts            # generateReport(), listReports()
│       │   ├── societies.ts          # getSociety(), updateSociety(), getDriveAuthUrl()
│       │   ├── members.ts            # listMembers(), addMember(), removeMembers()
│       │   ├── dashboard.ts          # getDashboard()
│       │   └── users.ts              # listUsers(), updateUser() [app admin]
│       │
│       ├── components/
│       │   ├── layout/
│       │   │   ├── Sidebar.svelte
│       │   │   ├── Topbar.svelte
│       │   │   └── SocietySwitcher.svelte
│       │   ├── shared/
│       │   │   ├── Button.svelte
│       │   │   ├── Modal.svelte
│       │   │   ├── Badge.svelte
│       │   │   ├── DataTable.svelte
│       │   │   ├── Pagination.svelte
│       │   │   ├── DateRangePicker.svelte
│       │   │   ├── FileUpload.svelte
│       │   │   ├── Toast.svelte
│       │   │   └── EmptyState.svelte
│       │   ├── transactions/
│       │   │   ├── TransactionTable.svelte
│       │   │   ├── TransactionForm.svelte    # Create/Edit modal
│       │   │   ├── TransactionFilters.svelte
│       │   │   └── DocumentList.svelte
│       │   ├── reports/
│       │   │   ├── ReportCard.svelte
│       │   │   └── GenerateReportModal.svelte
│       │   └── dashboard/
│       │       ├── SummaryCard.svelte
│       │       ├── CategoryBreakdown.svelte
│       │       └── RecentTransactions.svelte
│       │
│       └── utils/
│           ├── currency.ts           # formatINR(amount), parseAmount(str)
│           ├── dates.ts              # formatDate(), getPeriodRange(), etc.
│           ├── permissions.ts        # canEdit(), canViewDocuments(), isAdmin()
│           └── validation.ts         # Zod schemas for form validation
│
├── capacitor.config.ts
├── svelte.config.js
├── tailwind.config.js
└── vite.config.ts
```

---

## 6. Backend Project Structure

```
apps/api/
├── src/
│   ├── app.ts                        # Fastify app factory; registers all plugins + routes
│   ├── server.ts                     # Entry point: create app, listen, handle signals
│   ├── config.ts                     # Zod-validated config from process.env
│   │
│   ├── plugins/
│   │   ├── auth.ts                   # JWT verify, request.user decoration
│   │   ├── rbac.ts                   # requireSocietyRole(), requireAppAdmin() decorators
│   │   ├── database.ts               # Initialize DB adapter; decorate fastify.db
│   │   └── storage.ts                # Initialize storage adapter; decorate fastify.storage
│   │
│   ├── routes/
│   │   ├── auth.ts                   # /auth/* routes
│   │   ├── users.ts                  # /users/* routes
│   │   ├── societies.ts              # /societies/* routes
│   │   ├── members.ts                # /societies/:id/members/* routes
│   │   ├── categories.ts             # /societies/:id/categories/* routes
│   │   ├── transactions.ts           # /societies/:id/transactions/* routes
│   │   ├── documents.ts              # /societies/:id/transactions/:id/documents/* routes
│   │   ├── reports.ts                # /societies/:id/reports/* routes
│   │   └── dashboard.ts              # /societies/:id/dashboard route
│   │
│   ├── services/
│   │   ├── AuthService.ts
│   │   ├── UserService.ts
│   │   ├── SocietyService.ts
│   │   ├── TransactionService.ts
│   │   ├── DocumentService.ts
│   │   ├── ReportService.ts          # Orchestrates PDF generation + Drive upload
│   │   ├── DriveService.ts           # Google Drive operations
│   │   └── AuditService.ts           # Writes audit_logs entries
│   │
│   ├── repositories/
│   │   ├── UserRepository.ts
│   │   ├── SocietyRepository.ts
│   │   ├── TransactionRepository.ts
│   │   ├── DocumentRepository.ts
│   │   ├── ReportRepository.ts
│   │   ├── AuditLogRepository.ts
│   │   └── SessionRepository.ts
│   │
│   ├── adapters/
│   │   ├── db/
│   │   │   ├── IDbAdapter.ts
│   │   │   ├── PostgresAdapter.ts
│   │   │   └── SupabaseAdapter.ts
│   │   └── storage/
│   │       ├── IStorageAdapter.ts
│   │       └── GoogleDriveAdapter.ts
│   │
│   └── utils/
│       ├── crypto.ts                 # AES-256 encrypt/decrypt helpers
│       ├── pagination.ts             # Pagination query builder helper
│       └── errors.ts                 # AppError class, HTTP error factories
│
├── migrations/
│   ├── 001_initial_schema.sql
│   ├── 002_audit_logs.sql
│   └── 003_sessions.sql
│
├── scripts/
│   └── create-admin.ts               # CLI: node scripts/create-admin.ts --email ... --name ...
│
├── tsconfig.json
└── package.json
```

### Key Service: TransactionService (excerpt)

```typescript
// apps/api/src/services/TransactionService.ts
export class TransactionService {
  constructor(
    private readonly txnRepo: TransactionRepository,
    private readonly docRepo: DocumentRepository,
    private readonly driveService: DriveService,
    private readonly auditService: AuditService
  ) {}

  async createTransaction(
    dto: CreateTransactionDto,
    societyId: string,
    createdByUserId: string,
    file?: MultipartFile
  ): Promise<Transaction> {
    return this.txnRepo.db.transaction(async (trx) => {
      // 1. Save transaction
      const txn = await this.txnRepo.create(
        { ...dto, societyId, createdByUserId },
        trx
      );

      // 2. Upload attachment if provided (non-blocking to transaction success)
      if (file) {
        try {
          const buffer = await file.toBuffer();
          const uploadResult = await this.driveService.uploadTransactionDocument(
            societyId,
            txn.id,
            file.filename,
            file.mimetype,
            buffer,
            txn.transactionDate
          );
          await this.docRepo.create({
            transactionId: txn.id,
            societyId,
            driveFileId: uploadResult.fileId,
            driveWebViewLink: uploadResult.webViewLink,
            fileName: file.filename,
            mimeType: file.mimetype,
            uploadedByUserId: createdByUserId,
          }, trx);
        } catch (driveErr) {
          // Log Drive failure but don't fail the transaction
          this.logger.error({ err: driveErr, txnId: txn.id }, 'Drive upload failed');
        }
      }

      // 3. Write audit log
      await this.auditService.log({
        societyId,
        userId: createdByUserId,
        action: 'CREATE',
        entityType: 'transaction',
        entityId: txn.id,
        newValuesJson: dto,
      }, trx);

      return txn;
    });
  }
}
```

---

## 7. Google Drive Folder Structure

```
[Society's Google Drive Root]
│
└── Society Reporting App/               ← Created on first society setup
    │                                       ID stored in: societies.google_drive_root_folder_id
    └── {Society Name}/                   ← e.g., "Sunshine Heights CHS"
        │
        ├── Transactions/
        │   ├── 2025/
        │   │   ├── 01-January/
        │   │   │   ├── receipt-{txnId}-bill-electricity.pdf
        │   │   │   └── receipt-{txnId}-maintenance-4B.jpg
        │   │   └── 12-December/
        │   │       └── invoice-{txnId}-plumbing-work.pdf
        │   └── 2026/
        │       └── 03-March/
        │           └── receipt-{txnId}-security-deposit.png
        │
        └── Reports/
            ├── 2025/
            │   ├── income-statement-2025-Q4.pdf
            │   ├── balance-sheet-2025-12-31.pdf
            │   └── cash-flow-2025-annual.pdf
            └── 2026/
                ├── income-statement-2026-Q1.pdf
                └── balance-sheet-2026-03-31.pdf
```

**Folder creation strategy:**
- Root app folder created once per society on Drive linking
- Year folder created on first upload for that year
- Month folder created on first upload for that month
- Folder IDs are NOT stored in DB (resolved dynamically by name lookup)
- File naming convention: `{type}-{transactionId}-{sanitizedOriginalName}.{ext}`

---

## 8. Error Handling & Response Format

### AppError Class

```typescript
// apps/api/src/utils/errors.ts
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AppError';
  }
}

// Factory helpers
export const errors = {
  notFound: (entity: string, id: string) =>
    new AppError(404, 'NOT_FOUND', `${entity} with id '${id}' not found`),

  unauthorized: () =>
    new AppError(401, 'UNAUTHORIZED', 'Authentication required'),

  forbidden: () =>
    new AppError(403, 'FORBIDDEN', 'Insufficient permissions for this action'),

  validation: (details: Record<string, unknown>) =>
    new AppError(422, 'VALIDATION_ERROR', 'Request validation failed', details),

  driveNotLinked: (societyId: string) =>
    new AppError(400, 'DRIVE_NOT_LINKED', `Society ${societyId} has no linked Google Drive`),
};
```

### Fastify Error Handler

```typescript
// In app.ts
fastify.setErrorHandler((error, request, reply) => {
  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      success: false,
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
    });
  }

  // Unexpected errors
  fastify.log.error({ err: error, reqId: request.id }, 'Unhandled error');
  return reply.status(500).send({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
  });
});
```

### Standard HTTP Error Codes

| Code | HTTP Status | When Used |
|------|-------------|-----------|
| `UNAUTHORIZED` | 401 | No valid JWT |
| `FORBIDDEN` | 403 | Valid JWT but insufficient role |
| `NOT_FOUND` | 404 | Entity with given ID doesn't exist |
| `VALIDATION_ERROR` | 422 | Request body fails schema validation |
| `DRIVE_NOT_LINKED` | 400 | Society has no linked Google Drive |
| `DRIVE_UPLOAD_FAILED` | 502 | Google Drive API returned error |
| `CONFLICT` | 409 | Duplicate unique constraint (e.g., user already in society) |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

---

## 9. Configuration Schema

All configuration is loaded from environment variables and validated with Zod at startup. Invalid config causes the process to exit with a descriptive error.

```typescript
// apps/api/src/config.ts
import { z } from 'zod';

const configSchema = z.object({
  // ─── Server ───────────────────────────────────────────────────────────────
  NODE_ENV:              z.enum(['development', 'test', 'production']).default('development'),
  PORT:                  z.coerce.number().default(3000),
  HOST:                  z.string().default('0.0.0.0'),
  CORS_ORIGIN:           z.string().url(),              // e.g., http://localhost:5173

  // ─── Database ─────────────────────────────────────────────────────────────
  DATABASE_URL:          z.string().url(),              // postgres://user:pass@host:5432/dbname
  DB_ADAPTER:            z.enum(['postgres', 'supabase']).default('postgres'),

  // ─── Auth ─────────────────────────────────────────────────────────────────
  GOOGLE_CLIENT_ID:      z.string().min(1),
  GOOGLE_CLIENT_SECRET:  z.string().min(1),
  GOOGLE_REDIRECT_URI:   z.string().url(),              // {API_BASE}/api/v1/auth/google/callback
  JWT_SECRET:            z.string().min(32),
  JWT_EXPIRES_IN:        z.string().default('15m'),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('7d'),
  COOKIE_DOMAIN:         z.string().optional(),

  // ─── Storage ──────────────────────────────────────────────────────────────
  STORAGE_ADAPTER:       z.enum(['google-drive', 'local']).default('google-drive'),
  ENCRYPTION_KEY:        z.string().length(64),         // 32-byte hex string (256-bit key)

  // ─── Optional / Feature Flags ─────────────────────────────────────────────
  LOG_LEVEL:             z.enum(['trace', 'debug', 'info', 'warn', 'error']).default('info'),
  MAX_UPLOAD_SIZE_MB:    z.coerce.number().default(10),
  REPORT_PDF_ENGINE:     z.enum(['pdfkit', 'puppeteer']).default('pdfkit'),
});

export type AppConfig = z.infer<typeof configSchema>;

export const config = configSchema.parse(process.env);
```

### Frontend Environment Variables (`.env`)

```bash
# apps/web/.env
PUBLIC_API_URL=http://localhost:3000/api/v1
PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

### Required Secrets Summary

| Variable | Where Used | How to Generate |
|----------|-----------|-----------------|
| `JWT_SECRET` | Backend JWT signing | `openssl rand -base64 48` |
| `ENCRYPTION_KEY` | Drive token encryption (AES-256) | `openssl rand -hex 32` |
| `GOOGLE_CLIENT_ID` | Frontend + Backend OAuth | Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | Backend OAuth token exchange | Google Cloud Console |
| `DATABASE_URL` | Backend DB connection | PostgreSQL connection string |
