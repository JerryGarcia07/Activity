-- 004_create_users_and_link_tasks.sql
-- Crea tabla de usuarios y vincula cada tarea a su propietario (user_id) para aislamiento privado.

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_users_name_not_empty
    CHECK (char_length(btrim(name)) > 0),

  CONSTRAINT chk_users_email_not_empty
    CHECK (char_length(btrim(email)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));

ALTER TABLE tasks
  ADD COLUMN IF NOT EXISTS user_id UUID NULL REFERENCES users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks (user_id);
