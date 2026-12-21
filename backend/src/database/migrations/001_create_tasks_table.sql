-- 001_create_tasks_table.sql
-- Esquema principal de tareas y programación semanal

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  description TEXT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  scheduled_date DATE NULL,
  start_time VARCHAR(5) NULL,
  end_time VARCHAR(5) NULL,

  CONSTRAINT chk_tasks_title_not_empty
    CHECK (char_length(btrim(title)) > 0),

  CONSTRAINT chk_tasks_status
    CHECK (status IN ('pending', 'completed')),

  CONSTRAINT chk_tasks_schedule_completeness
    CHECK (
      (scheduled_date IS NULL AND start_time IS NULL AND end_time IS NULL)
      OR
      (scheduled_date IS NOT NULL AND start_time IS NOT NULL AND end_time IS NOT NULL)
    ),

  CONSTRAINT chk_tasks_start_time_format
    CHECK (start_time IS NULL OR start_time ~ '^([01][0-9]|2[0-3]):(00|30)$'),

  CONSTRAINT chk_tasks_end_time_format
    CHECK (end_time IS NULL OR end_time ~ '^(([01][0-9]|2[0-3]):(00|30)|24:00)$'),

  CONSTRAINT chk_tasks_time_order
    CHECK (start_time IS NULL OR end_time IS NULL OR start_time < end_time)
);

CREATE INDEX IF NOT EXISTS idx_tasks_scheduled_date ON tasks (scheduled_date);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks (status);
