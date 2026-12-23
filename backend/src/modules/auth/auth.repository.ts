import { pool } from '../../config/database';
import { PublicUser, UserWithPassword } from './auth.types';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  has_seen_tour: boolean;
  created_at: Date | string;
}

function toIsoString(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : val;
}

function mapPublicUser(row: Omit<UserRow, 'password_hash'>): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    hasSeenTour: Boolean(row.has_seen_tour),
    createdAt: toIsoString(row.created_at),
  };
}

export class AuthRepository {
  async findByEmail(email: string): Promise<UserWithPassword | null> {
    const result = await pool.query<UserRow>(
      `
      SELECT id, name, email, password_hash, has_seen_tour, created_at
      FROM users
      WHERE LOWER(email) = LOWER($1)
      LIMIT 1
      `,
      [email]
    );

    if (result.rowCount === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      ...mapPublicUser(row),
      passwordHash: row.password_hash,
    };
  }

  async findById(id: string): Promise<PublicUser | null> {
    const result = await pool.query<Omit<UserRow, 'password_hash'>>(
      `
      SELECT id, name, email, has_seen_tour, created_at
      FROM users
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (result.rowCount === 0) {
      return null;
    }

    return mapPublicUser(result.rows[0]);
  }

  async create(input: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<PublicUser> {
    const result = await pool.query<Omit<UserRow, 'password_hash'>>(
      `
      INSERT INTO users (name, email, password_hash, has_seen_tour)
      VALUES ($1, $2, $3, FALSE)
      RETURNING id, name, email, has_seen_tour, created_at
      `,
      [input.name, input.email, input.passwordHash]
    );

    return mapPublicUser(result.rows[0]);
  }

  async markTourCompleted(userId: string): Promise<PublicUser | null> {
    const result = await pool.query<Omit<UserRow, 'password_hash'>>(
      `
      UPDATE users
      SET has_seen_tour = TRUE
      WHERE id = $1
      RETURNING id, name, email, has_seen_tour, created_at
      `,
      [userId]
    );

    if (result.rowCount === 0) {
      return null;
    }

    return mapPublicUser(result.rows[0]);
  }
}
