import cors from 'cors';
import express from 'express';
import { checkDatabaseConnection } from './config/database';
import { env } from './config/env';
import { requireAuth } from './middlewares/authMiddleware';
import { errorHandler } from './middlewares/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { taskRouter } from './modules/tasks/task.routes';
import { usersRouter } from './modules/users/users.routes';

export function createApp() {
  const app = express();

  const allowedOrigins = env.corsOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (
          !origin ||
          env.corsOrigin === '*' ||
          allowedOrigins.includes(origin) ||
          /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
        ) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origen no permitido por CORS: ${origin}`));
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', async (_req, res) => {
    try {
      await checkDatabaseConnection();
      res.status(200).json({
        status: 'ok',
        database: 'connected',
      });
    } catch {
      res.status(503).json({
        status: 'error',
        database: 'disconnected',
      });
    }
  });

  // Rutas públicas y /me de autenticación
  app.use('/api/auth', authRouter);

  // Todas las rutas de tareas están protegidas y aisladas por usuario autenticado
  app.use('/api/tasks', requireAuth, taskRouter);

  // Rutas de configuración del usuario autenticado
  app.use('/api/users', requireAuth, usersRouter);

  app.use(errorHandler);

  return app;
}
