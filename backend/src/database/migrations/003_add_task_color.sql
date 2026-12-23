-- 003_add_task_color.sql
-- Agrega columna de color hexadecimal sólido a cada tarea y asigna colores distintos a las existentes.

ALTER TABLE tasks
  ADD COLUMN IF NOT EXISTS color VARCHAR(7) NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_tasks_color_hex'
  ) THEN
    ALTER TABLE tasks
      ADD CONSTRAINT chk_tasks_color_hex
      CHECK (color IS NULL OR color ~ '^#[0-9A-Fa-f]{6}$');
  END IF;
END $$;

-- Asignar colores rotativos distintos de la paleta a las tareas ya registradas que no tengan color
WITH palette AS (
  SELECT ARRAY[
    '#4F46E5',
    '#059669',
    '#D97706',
    '#DB2777',
    '#0891B2',
    '#7C3AED',
    '#EA580C',
    '#2563EB'
  ]::text[] AS colors
),
numbered AS (
  SELECT
    id,
    ROW_NUMBER() OVER (ORDER BY created_at ASC, id ASC) AS rn
  FROM tasks
  WHERE color IS NULL
)
UPDATE tasks t
SET color = (SELECT colors[((n.rn - 1) % array_length(colors, 1)) + 1] FROM palette)
FROM numbered n
WHERE t.id = n.id;
