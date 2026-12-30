-- ============================================================================
-- Planifica — Migración completa para Supabase (Esquema + Datos actuales)
-- Generado: 2026-12-28 21:10:37 -05:00
-- Compatible con Supabase SQL Editor (sin OWNER, GRANT/REVOKE ni COPY).
-- Orden de tablas respetando llaves foráneas:
--   1. schema_migrations
--   2. users
--   3. tasks          (FK -> users.id ON DELETE CASCADE)
--   4. task_schedules (FK -> tasks.id ON DELETE CASCADE)
-- ============================================================================

BEGIN;

-- Extensión segura en Supabase (gen_random_uuid() también es nativa en PG 13+)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Tabla: schema_migrations
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.schema_migrations (
    filename    character varying(255) NOT NULL,
    executed_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT schema_migrations_pkey PRIMARY KEY (filename)
);

-- ----------------------------------------------------------------------------
-- 2. Tabla: users
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
    id            uuid DEFAULT gen_random_uuid() NOT NULL,
    name          character varying(120) NOT NULL,
    email         character varying(255) NOT NULL,
    password_hash text,
    created_at    timestamp with time zone DEFAULT now() NOT NULL,
    has_seen_tour boolean DEFAULT false NOT NULL,
    google_id     text,
    auth_provider character varying(20) DEFAULT 'local'::character varying NOT NULL,
    avatar_url    text,
    CONSTRAINT users_pkey PRIMARY KEY (id),
    CONSTRAINT chk_users_auth_provider CHECK ((auth_provider)::text = ANY (ARRAY['local'::character varying, 'google'::character varying]::text[])),
    CONSTRAINT chk_users_email_not_empty CHECK (char_length(btrim((email)::text)) > 0),
    CONSTRAINT chk_users_name_not_empty CHECK (char_length(btrim((name)::text)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower
    ON public.users USING btree (lower((email)::text));

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_id
    ON public.users USING btree (google_id)
    WHERE (google_id IS NOT NULL);

-- ----------------------------------------------------------------------------
-- 3. Tabla: tasks
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tasks (
    id             uuid DEFAULT gen_random_uuid() NOT NULL,
    title          character varying(200) NOT NULL,
    description    text,
    status         character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    created_at     timestamp with time zone DEFAULT now() NOT NULL,
    scheduled_date date,
    start_time     character varying(5),
    end_time       character varying(5),
    task_type      character varying(20) DEFAULT 'single'::character varying NOT NULL,
    color          character varying(7),
    user_id        uuid,
    CONSTRAINT tasks_pkey PRIMARY KEY (id),
    CONSTRAINT tasks_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE,
    CONSTRAINT chk_tasks_color_hex CHECK ((color IS NULL) OR ((color)::text ~ '^#[0-9A-Fa-f]{6}$'::text)),
    CONSTRAINT chk_tasks_end_time_format CHECK ((end_time IS NULL) OR ((end_time)::text ~ '^(([01][0-9]|2[0-3]):(00|30)|24:00)$'::text)),
    CONSTRAINT chk_tasks_schedule_completeness CHECK (
        ((scheduled_date IS NULL) AND (start_time IS NULL) AND (end_time IS NULL))
        OR
        ((scheduled_date IS NOT NULL) AND (start_time IS NOT NULL) AND (end_time IS NOT NULL))
    ),
    CONSTRAINT chk_tasks_start_time_format CHECK ((start_time IS NULL) OR ((start_time)::text ~ '^([01][0-9]|2[0-3]):(00|30)$'::text)),
    CONSTRAINT chk_tasks_status CHECK ((status)::text = ANY (ARRAY['pending'::character varying, 'completed'::character varying]::text[])),
    CONSTRAINT chk_tasks_task_type CHECK ((task_type)::text = ANY (ARRAY['single'::character varying, 'reusable'::character varying]::text[])),
    CONSTRAINT chk_tasks_time_order CHECK ((start_time IS NULL) OR (end_time IS NULL) OR ((start_time)::text < (end_time)::text)),
    CONSTRAINT chk_tasks_title_not_empty CHECK (char_length(btrim((title)::text)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_tasks_scheduled_date ON public.tasks USING btree (scheduled_date);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON public.tasks USING btree (status);
CREATE INDEX IF NOT EXISTS idx_tasks_task_type ON public.tasks USING btree (task_type);
CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON public.tasks USING btree (user_id);

-- ----------------------------------------------------------------------------
-- 4. Tabla: task_schedules
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.task_schedules (
    id             uuid DEFAULT gen_random_uuid() NOT NULL,
    task_id        uuid NOT NULL,
    scheduled_date date NOT NULL,
    start_time     character varying(5) NOT NULL,
    end_time       character varying(5) NOT NULL,
    status         character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    created_at     timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT task_schedules_pkey PRIMARY KEY (id),
    CONSTRAINT task_schedules_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE,
    CONSTRAINT chk_task_schedules_end_time_format CHECK ((end_time)::text ~ '^(([01][0-9]|2[0-3]):(00|30)|24:00)$'::text),
    CONSTRAINT chk_task_schedules_start_time_format CHECK ((start_time)::text ~ '^([01][0-9]|2[0-3]):(00|30)$'::text),
    CONSTRAINT chk_task_schedules_status CHECK ((status)::text = ANY (ARRAY['pending'::character varying, 'completed'::character varying]::text[])),
    CONSTRAINT chk_task_schedules_time_order CHECK ((start_time)::text < (end_time)::text)
);

CREATE INDEX IF NOT EXISTS idx_task_schedules_date ON public.task_schedules USING btree (scheduled_date);
CREATE INDEX IF NOT EXISTS idx_task_schedules_status ON public.task_schedules USING btree (status);
CREATE INDEX IF NOT EXISTS idx_task_schedules_task_id ON public.task_schedules USING btree (task_id);

-- ============================================================================
-- DATOS ACTUALES (respetando orden de llaves foráneas)
-- ============================================================================

-- Datos de public.schema_migrations
INSERT INTO public.schema_migrations (filename, executed_at) VALUES ('001_create_tasks_table.sql', '2026-12-17 21:15:47.371145-05') ON CONFLICT DO NOTHING;
INSERT INTO public.schema_migrations (filename, executed_at) VALUES ('002_add_reusable_tasks_and_schedules.sql', '2026-12-20 21:27:03.999736-05') ON CONFLICT DO NOTHING;
INSERT INTO public.schema_migrations (filename, executed_at) VALUES ('003_add_task_color.sql', '2026-12-22 22:21:46.08417-05') ON CONFLICT DO NOTHING;
INSERT INTO public.schema_migrations (filename, executed_at) VALUES ('004_create_users_and_link_tasks.sql', '2026-12-22 23:16:44.20227-05') ON CONFLICT DO NOTHING;
INSERT INTO public.schema_migrations (filename, executed_at) VALUES ('005_add_has_seen_tour_to_users.sql', '2026-12-23 00:20:46.628394-05') ON CONFLICT DO NOTHING;
INSERT INTO public.schema_migrations (filename, executed_at) VALUES ('006_add_google_oauth_to_users.sql', '2026-12-23 01:02:57.201459-05') ON CONFLICT DO NOTHING;

-- Datos de public.users
INSERT INTO public.users (id, name, email, password_hash, created_at, has_seen_tour, google_id, auth_provider, avatar_url) VALUES ('3dbc3f4f-d325-432f-aa7f-efa3624c9023', 'Ana Test', 'ana_test_auth@example.com', '$2b$10$q4yfsZoLYa/SIoBGvqYBOO3ygHHRma3GOke.oQVMKZpOr517zYLs2', '2026-12-22 23:33:40.917834-05', true, NULL, 'local', NULL) ON CONFLICT DO NOTHING;

-- Datos de public.tasks
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('c980df42-2e2a-404d-95ea-759fd002bd11', 'Hacer Ejercio', 'Bailar o ejercio', 'pending', '2026-12-28 00:39:01.041712-05', NULL, NULL, NULL, 'reusable', '#DB2777', '3dbc3f4f-d325-432f-aa7f-efa3624c9023') ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('0bac6b82-6766-4f71-81e6-373a2a0cf836', 'git hub', 'subir a github el poryecto', 'pending', '2026-12-20 21:40:52.952519-05', '2026-12-24', '01:30', '02:30', 'single', '#059669', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('e328eea4-ca60-4dc8-b673-650431707f58', 'trabajra', 'trabajart en el ministerio', 'pending', '2026-12-20 21:10:03.147298-05', '2026-12-17', '02:00', '04:00', 'single', '#EA580C', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('ef62d815-1516-4b45-8598-588153489ef7', 'Estudiar inglés', 'Práctica diaria', 'pending', '2026-12-20 21:39:36.570434-05', NULL, NULL, NULL, 'reusable', '#2563EB', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('085c8d18-e596-45ce-b43e-226783f70ca3', 'Trabajar', 'Trabajar en el ministerio publico', 'pending', '2026-12-20 21:40:24.992806-05', NULL, NULL, NULL, 'reusable', '#4F46E5', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('eaf88267-d1e0-4e2c-9e74-2062dfecad49', 'Revisión de diseño UI', 'Validar estilos minimalistas', 'pending', '2026-12-17 21:34:02.688083-05', '2026-12-15', '01:30', '06:30', 'single', '#4F46E5', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('8b41af80-5ed7-45d6-b2c1-606d3576de2d', 'Sincronización de API', NULL, 'completed', '2026-12-17 21:34:04.154136-05', '2026-12-15', '08:30', '10:30', 'single', '#059669', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('95aabbd7-cb74-42a2-a7fb-204f2ecf458d', 'Trabajar', 'Trabajar en el ministerio publico', 'completed', '2026-12-18 00:14:56.870567-05', '2026-12-17', '08:00', '17:00', 'single', '#7C3AED', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('57734baa-c04a-4ce5-a9cc-f26788051587', 'Demo semanal confirmada', 'Con horario asignado', 'completed', '2026-12-17 22:32:15.835072-05', '2026-12-18', '09:00', '11:00', 'single', '#DB2777', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('00774391-b76b-4c55-8578-b54b0bb0e839', 'Documentar endpoints REST', 'Pendiente sin fecha', 'completed', '2026-12-17 22:31:58.589269-05', '2026-12-18', '11:30', '12:30', 'single', '#D97706', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('b27ca232-a6dc-4498-9bf1-d663dccd29ab', 'react', 'aprender react', 'completed', '2026-12-17 22:35:48.2026-05', '2026-12-19', '12:30', '13:30', 'single', '#0891B2', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('66ae0ffe-aeaf-4e8e-8b0f-11f9c71dea55', 'Revisar correo', NULL, 'completed', '2026-12-20 21:41:40.917964-05', '2026-12-21', '10:30', '11:30', 'single', '#D97706', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('d092ecd3-6c38-4cbf-8030-8b06bd73cd63', 'Estudiar', 'debo estudiar react', 'pending', '2026-12-26 09:31:17.361387-05', '2026-12-26', '13:00', '16:30', 'single', '#059669', '3dbc3f4f-d325-432f-aa7f-efa3624c9023') ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('237b88c5-b36b-4b75-b864-f287f144ef89', 'Mirar Anime', 'Ver anime y permearme al día', 'pending', '2026-12-28 00:41:44.994894-05', NULL, NULL, NULL, 'reusable', '#0891B2', '3dbc3f4f-d325-432f-aa7f-efa3624c9023') ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('5019f1ba-c214-4507-bd9f-b484c918d674', 'Trabajar', 'Trabajo en el ministerio Publico', 'pending', '2026-12-28 00:36:15.61777-05', NULL, NULL, NULL, 'reusable', '#4F46E5', '3dbc3f4f-d325-432f-aa7f-efa3624c9023') ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('09803948-10f4-4ddc-97e9-b84e18cde533', 'Jugar Killing Floor', NULL, 'pending', '2026-12-28 00:37:16.201332-05', NULL, NULL, NULL, 'reusable', '#D97706', '3dbc3f4f-d325-432f-aa7f-efa3624c9023') ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('74f09ddf-8ee0-437b-ae42-58f54ddc9bec', 'Intentar Subir el Proyecto', NULL, 'pending', '2026-12-28 00:44:03.345686-05', '2026-12-28', '20:00', '22:00', 'single', '#EA580C', '3dbc3f4f-d325-432f-aa7f-efa3624c9023') ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('f6507e02-412d-42bc-a68e-94a4992315ae', 'Estudiar', 'estudiar o avanzar con dar placer', 'pending', '2026-12-28 00:44:38.260159-05', NULL, NULL, NULL, 'reusable', '#2563EB', '3dbc3f4f-d325-432f-aa7f-efa3624c9023') ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('f3dd3f19-3d1c-4723-a47b-809f29900faa', 'Alistarme', NULL, 'completed', '2026-12-28 00:45:15.516462-05', '2026-12-28', '06:30', '08:00', 'single', '#059669', '3dbc3f4f-d325-432f-aa7f-efa3624c9023') ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (id, title, description, status, created_at, scheduled_date, start_time, end_time, task_type, color, user_id) VALUES ('0156efa2-1ec6-4586-8a42-66db28e74fc9', 'Bañarme y cenar', NULL, 'completed', '2026-12-28 00:42:39.819448-05', '2026-12-28', '19:00', '20:00', 'single', '#7C3AED', '3dbc3f4f-d325-432f-aa7f-efa3624c9023') ON CONFLICT DO NOTHING;

-- Datos de public.task_schedules
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('88d7bffd-94e9-44c7-9118-14119fc06855', 'ef62d815-1516-4b45-8598-588153489ef7', '2026-12-22', '15:00', '16:30', 'pending', '2026-12-20 21:40:11.006545-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('316fda3c-bc6f-4274-bbf7-8cffe79c7179', '0bac6b82-6766-4f71-81e6-373a2a0cf836', '2026-12-24', '01:30', '02:30', 'pending', '2026-12-22 22:15:21.326516-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('a449c8e0-a2d5-4367-9b42-6bf4114376e1', 'e328eea4-ca60-4dc8-b673-650431707f58', '2026-12-17', '02:00', '04:00', 'pending', '2026-12-20 21:10:03.147298-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('c4410e01-5da8-44cd-8ed7-4696ebc4add9', 'eaf88267-d1e0-4e2c-9e74-2062dfecad49', '2026-12-15', '01:30', '06:30', 'pending', '2026-12-17 21:34:02.688083-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('36cfadd9-f613-4ad0-8cae-3c39d591a763', '8b41af80-5ed7-45d6-b2c1-606d3576de2d', '2026-12-15', '08:30', '10:30', 'completed', '2026-12-17 21:34:04.154136-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('157dc0dc-2862-4317-bf1b-98ca4a3ebe39', '95aabbd7-cb74-42a2-a7fb-204f2ecf458d', '2026-12-17', '08:00', '17:00', 'completed', '2026-12-18 00:14:56.870567-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('14c244b0-aa49-4a46-9207-a49b0216ffa1', '57734baa-c04a-4ce5-a9cc-f26788051587', '2026-12-18', '09:00', '11:00', 'completed', '2026-12-17 22:32:15.835072-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('a6ed1f7c-25f7-4aac-a750-1fd97a13f064', '00774391-b76b-4c55-8578-b54b0bb0e839', '2026-12-18', '11:30', '12:30', 'completed', '2026-12-17 22:31:58.589269-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('f9053141-72f5-4acc-b186-1126ee9cdd7d', 'b27ca232-a6dc-4498-9bf1-d663dccd29ab', '2026-12-19', '12:30', '13:30', 'completed', '2026-12-17 22:35:48.2026-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('821adda9-7f0b-411d-9739-60ba6ebc9575', '66ae0ffe-aeaf-4e8e-8b0f-11f9c71dea55', '2026-12-21', '10:30', '11:30', 'completed', '2026-12-21 23:44:45.64055-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('f5702142-41a3-4260-8366-2ea3ab25a574', 'ef62d815-1516-4b45-8598-588153489ef7', '2026-12-24', '05:30', '06:30', 'pending', '2026-12-22 22:18:41.327391-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('ca66083c-ce98-481a-b005-b9ac17e7f336', 'ef62d815-1516-4b45-8598-588153489ef7', '2026-12-22', '00:00', '01:00', 'pending', '2026-12-22 22:21:32.894186-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('e6ce213f-c03c-41df-b926-f8a12f3c97cb', '09803948-10f4-4ddc-97e9-b84e18cde533', '2027-01-01', '00:00', '03:30', 'pending', '2026-12-28 00:37:42.409757-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('308956b1-80a1-431e-8891-0b53a173e8ea', '09803948-10f4-4ddc-97e9-b84e18cde533', '2027-01-02', '00:00', '03:30', 'pending', '2026-12-28 00:37:49.634111-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('db977079-3425-40cd-8af0-3c55914e9845', 'd092ecd3-6c38-4cbf-8030-8b06bd73cd63', '2026-12-26', '13:00', '16:30', 'pending', '2026-12-26 11:03:33.212459-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('2155f78b-0fbe-4059-8583-21e83a4c3a1a', 'c980df42-2e2a-404d-95ea-759fd002bd11', '2026-12-29', '19:00', '20:00', 'pending', '2026-12-28 00:39:14.090342-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('f264e3ab-ddef-4ae0-b380-4e0f64d2a4e4', 'c980df42-2e2a-404d-95ea-759fd002bd11', '2026-12-30', '19:00', '20:00', 'pending', '2026-12-28 00:39:16.642258-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('808e5173-1f7e-4cb5-b9a1-c8625a35b82c', '237b88c5-b36b-4b75-b864-f287f144ef89', '2026-12-29', '17:00', '18:00', 'pending', '2026-12-28 00:42:01.660418-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('3288b276-fefe-49c0-8d29-7cc2d7cea9db', '5019f1ba-c214-4507-bd9f-b484c918d674', '2026-12-31', '08:00', '12:30', 'pending', '2026-12-28 00:36:43.409747-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('7c69fa46-676c-493d-b848-c2be2545ab7c', '5019f1ba-c214-4507-bd9f-b484c918d674', '2026-12-30', '08:00', '17:00', 'pending', '2026-12-28 00:36:37.881532-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('1fb44b30-033f-422f-824e-f150832b1f0c', '5019f1ba-c214-4507-bd9f-b484c918d674', '2026-12-29', '08:00', '17:00', 'pending', '2026-12-28 00:36:33.097565-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('15416eb5-5f76-4dc3-b577-fa8665d0ffb5', 'c980df42-2e2a-404d-95ea-759fd002bd11', '2026-12-28', '18:00', '19:00', 'pending', '2026-12-28 00:39:06.922591-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('224f8489-2ae7-4090-8b85-c36af5ff09fb', '74f09ddf-8ee0-437b-ae42-58f54ddc9bec', '2026-12-28', '20:00', '22:00', 'pending', '2026-12-28 00:44:06.247955-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('0a2debef-16a9-4605-b4d1-81f912855c5f', 'f6507e02-412d-42bc-a68e-94a4992315ae', '2026-12-28', '22:00', '24:00', 'pending', '2026-12-28 00:44:44.533129-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('15f327ec-7895-4807-8eee-82d50eef000f', '5019f1ba-c214-4507-bd9f-b484c918d674', '2026-12-28', '08:00', '17:00', 'completed', '2026-12-28 00:36:19.418113-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('08b08a3c-1aeb-46e8-ab0b-1f16eb06f9e1', 'f3dd3f19-3d1c-4723-a47b-809f29900faa', '2026-12-28', '06:30', '08:00', 'completed', '2026-12-28 00:45:20.005023-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('8c776d9d-e9c4-4e49-a322-305a84df0be0', '237b88c5-b36b-4b75-b864-f287f144ef89', '2026-12-28', '17:00', '18:00', 'completed', '2026-12-28 00:41:52.508128-05') ON CONFLICT DO NOTHING;
INSERT INTO public.task_schedules (id, task_id, scheduled_date, start_time, end_time, status, created_at) VALUES ('846c7ddb-2377-40c8-a793-51978f06bcff', '0156efa2-1ec6-4586-8a42-66db28e74fc9', '2026-12-28', '19:00', '20:00', 'completed', '2026-12-28 00:42:42.691955-05') ON CONFLICT DO NOTHING;

COMMIT;
