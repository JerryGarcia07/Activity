import { pool } from '../../config/database';
import { AuthProvider, PublicUser } from '../auth/auth.types';

interface UserDbRow {
  id: string;
  name: string;
  email: string;
  password_hash: string | null;
  auth_provider: AuthProvider;
  avatar_url: string | null;
  has_seen_tour: boolean;
  created_at: Date | string;
}

export interface UserAuthRecord extends PublicUser {
  passwordHash: string | null;
}

function toIsoString(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : val;
}

function mapPublicUser(row: Omit<UserDbRow, 'password_hash'>): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    authProvider: row.auth_provider || 'local',
    avatarUrl: row.avatar_url ?? null,
    hasSeenTour: Boolean(row.has_seen_tour),
    createdAt: toIsoString(row.created_at),
  };
}

export class UsersRepository {
  async findAuthById(userId: string): Promise<UserAuthRecord | null> {
    const result = await pool.query<UserDbRow>(
      `
      SELECT id, name, email, password_hash, auth_provider, avatar_url, has_seen_tour, created_at
      FROM users
      WHERE id = $1
      LIMIT 1
      `,
      [userId]
    );

    if (result.rowCount === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      ...mapPublicUser(row),
      passwordHash: row.password_hash ?? null,
    };
  }

  async updateProfile(
    userId: string,
    input: { name?: string; avatarUrl?: string | null }
  ): Promise<PublicUser | null> {
    const setClauses: string[] = [];
    const values: Array<string | null> = [];

    if (input.name !== undefined) {
      values.push(input.name);
      setClauses.push(`name = $${values.length}`);
    }

    if (input.avatarUrl !== undefined) {
      values.push(input.avatarUrl);
      setClauses.push(`avatar_url = $${values.length}`);
    }

    if (setClauses.length === 0) {
      const existing = await this.findAuthById(userId);
      if (!existing) return null;
      const { passwordHash: _ignored, ...publicUser } = existing;
      return publicUser;
    }

    values.push(userId);
    const result = await pool.query<Omit<UserDbRow, 'password_hash'>>(
      `
      UPDATE users
      SET ${setClauses.join(', ')}
      WHERE id = $${values.length}
      RETURNING id, name, email, auth_provider, avatar_url, has_seen_tour, created_at
      `,
      values
    );

    if (result.rowCount === 0) {
      return null;
    }

    return mapPublicUser(result.rows[0]);
  }

  async updateAvatar(
    userId: string,
    avatarUrl: string | null
  ): Promise<PublicUser | null> {
    const result = await pool.query<Omit<UserDbRow, 'password_hash'>>(
      `
      UPDATE users
      SET avatar_url = $1
      WHERE id = $2
      RETURNING id, name, email, auth_provider, avatar_url, has_seen_tour, created_at
      `,
      [avatarUrl, userId]
    );

    if (result.rowCount === 0) {
      return null;
    }

    return mapPublicUser(result.rows[0]);
  }

  async updatePassword(userId: string, passwordHash: string): Promise<boolean> {
    const result = await pool.query(
      `
      UPDATE users
      SET password_hash = $1
      WHERE id = $2
      `,
      [passwordHash, userId]
    );

    return (result.rowCount ?? 0) > 0;
  }

  async deleteUser(userId: string): Promise<boolean> {
    const result = await pool.query(
      `
      DELETE FROM users
      WHERE id = $1
      `,
      [userId]
    );

    return (result.rowCount ?? 0) > 0;
  }
}
