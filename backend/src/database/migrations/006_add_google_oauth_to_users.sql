-- 006_add_google_oauth_to_users.sql
-- Agrega soporte para autenticación con Google OAuth conservando los usuarios locales existentes.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS google_id TEXT NULL,
  ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(20) NOT NULL DEFAULT 'local',
  ADD COLUMN IF NOT EXISTS avatar_url TEXT NULL;

ALTER TABLE users
  ALTER COLUMN password_hash DROP NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_users_auth_provider'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT chk_users_auth_provider
      CHECK (auth_provider IN ('local', 'google'));
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_id
  ON users (google_id)
  WHERE google_id IS NOT NULL;
