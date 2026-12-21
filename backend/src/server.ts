import { createApp } from './app';
import { checkDatabaseConnection } from './config/database';
import { env } from './config/env';
import { runMigrations } from './database/migrate';

async function bootstrap(): Promise<void> {
  try {
    await runMigrations();
    await checkDatabaseConnection();
    console.log(
      `Conexión con PostgreSQL establecida (${env.db.host}:${env.db.port}/${env.db.database}).`
    );
  } catch (error) {
    console.error(
      'Error crítico al conectar o migrar PostgreSQL. Revise backend/.env:',
      error
    );
    process.exit(1);
  }

  const app = createApp();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`Servidor backend escuchando en http://localhost:${env.port}`);
  });
}

bootstrap();
