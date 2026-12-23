-- 005_add_has_seen_tour_to_users.sql
-- Agrega indicador booleano para mostrar el tutorial interactivo únicamente la primera vez.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS has_seen_tour BOOLEAN NOT NULL DEFAULT FALSE;
