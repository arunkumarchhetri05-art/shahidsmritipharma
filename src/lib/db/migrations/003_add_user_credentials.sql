-- Migration: 003_add_user_credentials.sql
-- Goal: Add password hashing, forced reset tracking, and brute-force lockout columns to users table

BEGIN;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS locked_until TIMESTAMP WITH TIME ZONE NULL,
  ADD COLUMN IF NOT EXISTS reset_token VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS reset_token_expires TIMESTAMP WITH TIME ZONE NULL;

-- Index for fast lookup on login and active status
CREATE INDEX IF NOT EXISTS idx_users_email_active ON public.users (email, is_active);

COMMIT;
