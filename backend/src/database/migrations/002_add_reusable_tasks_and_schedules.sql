-- 002_add_reusable_tasks_and_schedules.sql
-- Agrega soporte para tareas reutilizables y una tabla independiente de programaciones (task_schedules)
-- Conservando intactos todos los datos existentes en tasks.

ALTER TABLE tasks
  ADD COLUMN IF NOT EXISTS task_type VARCHAR(20) NOT NULL DEFAULT 'single';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_tasks_task_type'
  ) THEN
    ALTER TABLE tasks
      ADD CONSTRAINT chk_tasks_task_type
      CHECK (task_type IN ('single', 'reusable'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS task_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  scheduled_date DATE NOT NULL,
  start_time VARCHAR(5) NOT NULL,
  end_time VARCHAR(5) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_task_schedules_status
    CHECK (status IN ('pending', 'completed')),

  CONSTRAINT chk_task_schedules_start_time_format
    CHECK (start_time ~ '^([01][0-9]|2[0-3]):(00|30)$'),

  CONSTRAINT chk_task_schedules_end_time_format
    CHECK (end_time ~ '^(([01][0-9]|2[0-3]):(00|30)|24:00)$'),

  CONSTRAINT chk_task_schedules_time_order
    CHECK (start_time < end_time)
);

CREATE INDEX IF NOT EXISTS idx_task_schedules_task_id ON task_schedules (task_id);
CREATE INDEX IF NOT EXISTS idx_task_schedules_date ON task_schedules (scheduled_date);
CREATE INDEX IF NOT EXISTS idx_task_schedules_status ON task_schedules (status);
CREATE INDEX IF NOT EXISTS idx_tasks_task_type ON tasks (task_type);

-- Migrar todas las programaciones existentes de tasks hacia task_schedules sin perder datos
INSERT INTO task_schedules (task_id, scheduled_date, start_time, end_time, status, created_at)
SELECT t.id, t.scheduled_date, t.start_time, t.end_time, t.status, t.created_at
FROM tasks t
WHERE t.scheduled_date IS NOT NULL
  AND t.start_time IS NOT NULL
  AND t.end_time IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM task_schedules ts WHERE ts.task_id = t.id
  );
