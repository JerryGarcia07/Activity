import { Pool, types } from 'pg';
import { env } from './env';

// Preservar columnas DATE (OID 1082) como cadenas exactas 'YYYY-MM-DD' sin desfases UTC
types.setTypeParser(1082, (value: string) => value);

export const pool = new Pool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  max: 10,
  idleTimeoutMillis: 30000,
});

export async function checkDatabaseConnection(): Promise<boolean> {
  const client = await pool.connect();
  try {
    await client.query('SELECT 1');
    return true;
  } finally {
    client.release();
  }
}
