-- PostgreSQL persistence tables for CuadreEnv USM (sessions, revocations, RBAC, plans, modules)

CREATE TABLE IF NOT EXISTS usm_revoked_tokens (
  token_hash TEXT PRIMARY KEY,
  revoked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_usm_revoked_tokens_expires ON usm_revoked_tokens (expires_at);

CREATE TABLE IF NOT EXISTS usm_revocation_stamps (
  scope_key TEXT PRIMARY KEY,
  scope_type TEXT NOT NULL,
  revoked_at_ms BIGINT NOT NULL DEFAULT 0,
  security_stamp INT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usm_refresh_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  company_id INT NULL,
  family_id TEXT NOT NULL,
  expires_at_ms BIGINT NOT NULL,
  compromised BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_usm_refresh_tokens_family ON usm_refresh_tokens (family_id);
CREATE INDEX IF NOT EXISTS idx_usm_refresh_tokens_expires ON usm_refresh_tokens (expires_at_ms);

CREATE TABLE IF NOT EXISTS usm_roles (
  id SERIAL PRIMARY KEY,
  company_id INT NOT NULL DEFAULT 0,
  company_name TEXT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#4B3FDE',
  is_system_role BOOLEAN NOT NULL DEFAULT FALSE,
  modules_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  permissions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, name)
);

CREATE TABLE IF NOT EXISTS usm_subscription_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  project_id TEXT NOT NULL,
  project_name TEXT NOT NULL,
  badge_color TEXT NOT NULL DEFAULT '#4B3FDE',
  price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  billing_cycle TEXT NOT NULL DEFAULT 'mensual',
  user_limit INT NOT NULL DEFAULT 5,
  features_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  active_subscribers INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usm_project_modules (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Operaciones & Stock',
  icon TEXT NOT NULL DEFAULT 'box',
  monthly_price_addon NUMERIC(12, 2) NOT NULL DEFAULT 0,
  min_version TEXT NOT NULL DEFAULT '1.0',
  active_projects_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
