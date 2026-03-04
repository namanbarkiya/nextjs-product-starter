-- =============================================================
-- NIYA TEMPLATE — DATABASE SETUP SCRIPT
-- =============================================================
-- Works with standard PostgreSQL (no Supabase dependency).
-- Run via: node lib/db/scripts/run-setup.mjs
--
-- To connect:
--   PG:     DATABASE_URL=postgresql://user:pass@host:5432/db
--   SQLite: leave DATABASE_URL unset (uses local.db automatically)
-- =============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================
-- USERS TABLE
-- Standalone user table — not tied to any auth provider.
-- Replace or extend as needed for your product.
-- =============================================================

CREATE TABLE IF NOT EXISTS users (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email       TEXT NOT NULL UNIQUE,
    name        TEXT,
    avatar_url  TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);

-- =============================================================
-- USER PROFILES TABLE
-- Extended profile data — optional, linked to users.
-- =============================================================

CREATE TABLE IF NOT EXISTS user_profiles (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,

    -- Identity
    full_name           TEXT,
    display_name        TEXT,
    bio                 TEXT,
    avatar_url          TEXT,

    -- Contact
    phone               TEXT,
    country             TEXT,
    timezone            TEXT NOT NULL DEFAULT 'UTC',
    locale              TEXT NOT NULL DEFAULT 'en',

    -- Social
    website             TEXT,
    twitter_url         TEXT,
    linkedin_url        TEXT,
    github_url          TEXT,

    -- Professional
    company             TEXT,
    job_title           TEXT,

    -- Preferences
    is_public           BOOLEAN NOT NULL DEFAULT false,
    email_notifications BOOLEAN NOT NULL DEFAULT true,
    marketing_emails    BOOLEAN NOT NULL DEFAULT false,

    -- Timestamps
    last_seen_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON user_profiles (user_id);

-- =============================================================
-- UPDATED_AT TRIGGER
-- Automatically keeps updated_at in sync on every UPDATE.
-- =============================================================

CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

DROP TRIGGER IF EXISTS trg_user_profiles_updated_at ON user_profiles;
CREATE TRIGGER trg_user_profiles_updated_at
    BEFORE UPDATE ON user_profiles
    FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- =============================================================
-- SESSIONS TABLE  (only needed if you use server-side sessions)
-- Remove if you use JWT-only auth.
-- =============================================================

CREATE TABLE IF NOT EXISTS sessions (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token         TEXT NOT NULL UNIQUE,
    expires_at    TIMESTAMPTZ NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_token     ON sessions (token);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id   ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires   ON sessions (expires_at);

-- =============================================================
-- ADD YOUR PRODUCT TABLES BELOW THIS LINE
-- =============================================================

-- Example:
-- CREATE TABLE IF NOT EXISTS items (
--     id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
--     user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
--     title       TEXT NOT NULL,
--     created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
-- );

DO $$
BEGIN
    RAISE NOTICE '✓ Database setup complete.';
    RAISE NOTICE '  Tables: users, user_profiles, sessions';
    RAISE NOTICE '  Add your product tables at the bottom of setup.sql';
END $$;
