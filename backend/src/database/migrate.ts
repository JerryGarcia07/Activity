import fs from 'fs';
import path from 'path';
import { Client } from 'pg';
import { env } from '../config/env';
import { pool } from '../config/database';

async function ensureDatabaseExists(): Promise<void> {
  const adminClient = new Client({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: 'postgres',
  });

  await adminClient.connect();
  try {
    const dbName = env.db.database;
    if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
      throw new Error(`Nombre de base de datos inválido: ${dbName}`);
    }

    const existsResult = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName]
    );

    if (existsResult.rowCount === 0) {
      await adminClient.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Base de datos "${dbName}" creada correctamente.`);
    }
  } finally {
    await adminClient.end();
  }
}

export async function runMigrations(): Promise<void> {
  await ensureDatabaseExists();

  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename VARCHAR(255) PRIMARY KEY,
        executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const migrationsDir = path.resolve(__dirname, 'migrations');
    const files = fs
      .readdirSync(migrationsDir)
      .filter((file) => file.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const alreadyApplied = await client.query(
        'SELECT 1 FROM schema_migrations WHERE filename = $1',
        [file]
      );

      if (alreadyApplied.rowCount && alreadyApplied.rowCount > 0) {
        continue;
      }

      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query(
          'INSERT INTO schema_migrations (filename) VALUES ($1)',
          [file]
        );
        await client.query('COMMIT');
        console.log(`Migración aplicada: ${file}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    client.release();
  }
}

if (require.main === module) {
  runMigrations()
    .then(async () => {
      console.log('Migraciones completadas con éxito.');
      await pool.end();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('Error al ejecutar las migraciones:', error);
      await pool.end();
      process.exit(1);
    });
}
