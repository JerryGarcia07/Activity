import cors from 'cors';
import express from 'express';
import { checkDatabaseConnection } from './config/database';
import { env } from './config/env';
import { errorHandler } from './middlewares/errorHandler';
import { taskRouter } from './modules/tasks/task.routes';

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
    })
  );

  app.use(express.json());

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

  app.use('/api/tasks', taskRouter);

  app.use(errorHandler);

  return app;
}
