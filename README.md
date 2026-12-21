# Planifica — Gestor de Tareas con Calendario Semanal

Aplicación web full-stack para crear, gestionar y programar tareas en un calendario semanal interactivo (lunes a domingo, 24 horas en intervalos de 30 minutos) mediante **Drag & Drop**, con persistencia real en **PostgreSQL**.

## Tecnologías utilizadas

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, `@dnd-kit/core`, `lucide-react`.
- **Backend**: Node.js, Express 4, TypeScript, `pg` (`node-postgres`), `zod`.
- **Base de datos**: PostgreSQL con sistema de migraciones SQL versionadas.
- **Pruebas**: Vitest y Supertest.

---

## Arquitectura del proyecto

```text
Calender/
├── backend/
│   ├── src/
│   │   ├── config/              # Variables de entorno y pool de conexión PostgreSQL
│   │   ├── database/            # Migraciones SQL y script ejecutor (crea BD si no existe)
│   │   ├── middlewares/         # Manejo centralizado de errores HTTP y Zod
│   │   ├── modules/tasks/       # Capas separadas: types, validation, domain, repository, service, controller, routes
│   │   ├── app.ts               # Aplicación Express
│   │   └── server.ts            # Punto de entrada HTTP
│   └── tests/                   # Pruebas unitarias de dominio y de integración API + PostgreSQL
├── frontend/
│   ├── src/
│   │   ├── api/                 # Cliente REST tipado (/api/tasks)
│   │   ├── components/          # Sidebar, Header, WeeklyPlanner, WeeklyCalendarGrid, PendingTasksPanel, TaskListView, Modales
│   │   ├── hooks/               # Estado sincronizado con el backend y notificaciones
│   │   ├── types/               # Modelos TypeScript
│   │   ├── utils/               # Cálculo de semanas lunes-domingo, intervalos de 30m, solapamientos y colores suaves
│   │   └── tests/               # Pruebas unitarias de calendario y Drag & Drop
├── docker-compose.yml           # Contenedor PostgreSQL opcional
└── package.json                 # Scripts unificados
```

---

## Requisitos previos

- **Node.js** `>= 20` y **npm** `>= 10`
- **PostgreSQL** `>= 14` (instalado localmente o mediante Docker)

---

## Instalación y configuración paso a paso

### 1. Instalar dependencias

Desde la raíz del proyecto (`d:\DESARROLLO WEB\PROYECTOS\Calender`):

```bash
npm run install:all
```

### 2. Configurar la conexión a PostgreSQL

Edita el archivo `backend/.env` (creado a partir de `backend/.env.example`) con las credenciales de tu instancia local de PostgreSQL:

```env
PORT=3001
CORS_ORIGIN=http://localhost:5173

DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=TU_CONTRASEÑA_DE_POSTGRES
DB_NAME=weekly_calendar
```

> **Alternativa con Docker**: Si no tienes un servicio local activo y prefieres usar Docker Desktop, ejecuta `docker compose up -d` en la raíz del proyecto; levantará PostgreSQL con las credenciales por defecto de `backend/.env.example` (`postgres` / `postgres_password`).

### 3. Crear la base de datos y ejecutar migraciones

El script de migración verifica automáticamente si la base de datos `weekly_calendar` existe (creándola en caso contrario) y aplica las migraciones pendientes en `backend/src/database/migrations/`:

```bash
npm run db:migrate
```

### 4. Ejecutar el proyecto en desarrollo

Abre **dos terminales** en la raíz del proyecto:

**Terminal 1 — Backend (`http://localhost:3001`):**

```bash
npm run dev:backend
```

**Terminal 2 — Frontend (`http://localhost:5173`):**

```bash
npm run dev:frontend
```

Luego abre `http://localhost:5173` en tu navegador.

---

## Compilación y pruebas

- **Ejecutar todas las pruebas (backend + frontend):**
  ```bash
  npm test
  ```
  *(Las pruebas de integración del backend usan automáticamente una base de datos aislada `weekly_calendar_test` para no alterar tus tareas reales).*

- **Compilar backend y frontend para producción:**
  ```bash
  npm run build
  ```

---

## Endpoints de la API REST

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Verifica estado del servidor y conexión a PostgreSQL |
| `GET` | `/api/tasks` | Lista tareas (`?status=pending\|completed`, `?scheduled=true\|false`, `?startDate=YYYY-MM-DD`, `?endDate=YYYY-MM-DD`) |
| `GET` | `/api/tasks/:id` | Obtiene una tarea por su UUID |
| `POST` | `/api/tasks` | Crea una nueva tarea (por defecto `pending` y sin horario asignado) |
| `PUT` | `/api/tasks/:id` | Actualiza datos completos o parciales de una tarea |
| `PATCH` | `/api/tasks/:id/schedule` | Asigna, mueve, redimensiona o limpia (`null`) la programación horaria (Drag & Drop) |
| `PATCH` | `/api/tasks/:id/status` | Marca una tarea como `pending` o `completed` |
| `DELETE` | `/api/tasks/:id` | Elimina una tarea |
