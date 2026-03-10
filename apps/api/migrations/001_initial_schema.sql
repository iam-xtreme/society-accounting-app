-- Enable uuid generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── users ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  google_id    VARCHAR(255) NOT NULL UNIQUE,
  email        VARCHAR(320) NOT NULL UNIQUE,
  name         VARCHAR(255) NOT NULL,
  avatar_url   TEXT,
  is_app_admin BOOLEAN NOT NULL DEFAULT FALSE,
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
CREATE INDEX IF NOT EXISTS idx_users_email     ON users(email);

-- ─── societies ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS societies (
  id                                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                                  VARCHAR(255) NOT NULL,
  registration_number                   VARCHAR(100),
  address                               TEXT,
  google_account_email                  VARCHAR(320),
  google_drive_root_folder_id           VARCHAR(255),
  google_drive_refresh_token_encrypted  TEXT,
  is_active                             BOOLEAN NOT NULL DEFAULT TRUE,
  created_at                            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── user_society_roles ───────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE society_role AS ENUM ('society_admin', 'member', 'auditor');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS user_society_roles (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id)      ON DELETE CASCADE,
  society_id UUID NOT NULL REFERENCES societies(id)  ON DELETE CASCADE,
  role       society_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_user_society UNIQUE (user_id, society_id)
);
CREATE INDEX IF NOT EXISTS idx_usr_user_id    ON user_society_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_usr_society_id ON user_society_roles(society_id);

-- ─── transaction_categories ───────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE transaction_type AS ENUM ('income', 'expense', 'transfer');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS transaction_categories (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id UUID NOT NULL REFERENCES societies(id) ON DELETE CASCADE,
  name       VARCHAR(100) NOT NULL,
  type       transaction_type NOT NULL,
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_category_society UNIQUE (society_id, name)
);
CREATE INDEX IF NOT EXISTS idx_categories_society_id ON transaction_categories(society_id);

-- ─── transactions ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id          UUID NOT NULL REFERENCES societies(id)              ON DELETE CASCADE,
  created_by_user_id  UUID NOT NULL REFERENCES users(id),
  category_id         UUID          REFERENCES transaction_categories(id),
  type                transaction_type NOT NULL,
  amount              DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
  description         TEXT NOT NULL,
  reference_number    VARCHAR(100),
  transaction_date    DATE NOT NULL,
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_txn_society_id       ON transactions(society_id);
CREATE INDEX IF NOT EXISTS idx_txn_transaction_date ON transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_txn_category_id      ON transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_txn_type             ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_txn_active           ON transactions(society_id) WHERE deleted_at IS NULL;

-- ─── documents ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS documents (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id      UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  society_id          UUID NOT NULL REFERENCES societies(id)    ON DELETE CASCADE,
  drive_file_id       VARCHAR(255) NOT NULL,
  drive_web_view_link TEXT NOT NULL,
  file_name           VARCHAR(500) NOT NULL,
  mime_type           VARCHAR(100) NOT NULL,
  file_size_bytes     BIGINT,
  uploaded_by_user_id UUID NOT NULL REFERENCES users(id),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_docs_transaction_id ON documents(transaction_id);
CREATE INDEX IF NOT EXISTS idx_docs_society_id     ON documents(society_id);

-- ─── reports ──────────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE report_type AS ENUM ('income_statement', 'balance_sheet', 'cash_flow');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS reports (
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
CREATE INDEX IF NOT EXISTS idx_reports_society_id   ON reports(society_id);
CREATE INDEX IF NOT EXISTS idx_reports_type         ON reports(type);
CREATE INDEX IF NOT EXISTS idx_reports_period_start ON reports(period_start);

-- ─── audit_logs ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id      UUID REFERENCES societies(id),
  user_id         UUID REFERENCES users(id),
  action          VARCHAR(50) NOT NULL,
  entity_type     VARCHAR(100) NOT NULL,
  entity_id       UUID NOT NULL,
  old_values_json JSONB,
  new_values_json JSONB,
  ip_address      INET,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_society_id ON audit_logs(society_id);
CREATE INDEX IF NOT EXISTS idx_audit_user_id    ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity_id  ON audit_logs(entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_logs(created_at);

-- ─── sessions ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sessions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(255) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id    ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

-- ─── updated_at triggers ──────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_societies_updated_at
  BEFORE UPDATE ON societies FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON transactions FOR EACH ROW EXECUTE FUNCTION set_updated_at();
