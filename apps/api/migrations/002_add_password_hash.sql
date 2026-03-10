-- Add optional password_hash for local/test users (non-Google login)
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
