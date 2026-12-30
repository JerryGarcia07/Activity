import { pool } from '../../config/database';
import { AuthProvider, PublicUser, UserWithPassword } from './auth.types';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string | null;
  google_id: string | null;
  auth_provider: AuthProvider;
  avatar_url: string | null;
  has_seen_tour: boolean;
  created_at: Date | string;
}

function toIsoString(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : val;
}

function mapPublicUser(row: Omit<UserRow, 'password_hash' | 'google_id'>): PublicUser {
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

function mapUserWithAuth(row: UserRow): UserWithPassword {
  return {
    ...mapPublicUser(row),
    googleId: row.google_id ?? null,
    passwordHash: row.password_hash ?? null,
  };
}

export class AuthRepository {
  async findByEmail(email: string): Promise<UserWithPassword | null> {
    const result = await pool.query<UserRow>(
      `
      SELECT id, name, email, password_hash, google_id, auth_provider, avatar_url, has_seen_tour, created_at
      FROM users
      WHERE LOWER(email) = LOWER($1)
      LIMIT 1
      `,
      [email]
    );

    if (result.rowCount === 0) {
      return null;
    }

    return mapUserWithAuth(result.rows[0]);
  }

  async findByGoogleId(googleId: string): Promise<UserWithPassword | null> {
    const result = await pool.query<UserRow>(
      `
      SELECT id, name, email, password_hash, google_id, auth_provider, avatar_url, has_seen_tour, created_at
      FROM users
      WHERE google_id = $1
      LIMIT 1
      `,
      [googleId]
    );

    if (result.rowCount === 0) {
      return null;
    }

    return mapUserWithAuth(result.rows[0]);
  }

  async findById(id: string): Promise<PublicUser | null> {
    const result = await pool.query<
      Omit<UserRow, 'password_hash' | 'google_id'>
    >(
      `
      SELECT id, name, email, auth_provider, avatar_url, has_seen_tour, created_at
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
    const result = await pool.query<
      Omit<UserRow, 'password_hash' | 'google_id'>
    >(
      `
      INSERT INTO users (name, email, password_hash, auth_provider, has_seen_tour)
      VALUES ($1, $2, $3, 'local', FALSE)
      RETURNING id, name, email, auth_provider, avatar_url, has_seen_tour, created_at
      `,
      [input.name, input.email, input.passwordHash]
    );

    return mapPublicUser(result.rows[0]);
  }

  async createGoogleUser(input: {
    name: string;
    email: string;
    googleId: string;
    avatarUrl: string | null;
  }): Promise<PublicUser> {
    const result = await pool.query<
      Omit<UserRow, 'password_hash' | 'google_id'>
    >(
      `
      INSERT INTO users (name, email, password_hash, google_id, auth_provider, avatar_url, has_seen_tour)
      VALUES ($1, $2, NULL, $3, 'google', $4, FALSE)
      RETURNING id, name, email, auth_provider, avatar_url, has_seen_tour, created_at
      `,
      [input.name, input.email, input.googleId, input.avatarUrl]
    );

    return mapPublicUser(result.rows[0]);
  }

  async linkGoogleAccount(
    userId: string,
    input: {
      googleId: string;
      avatarUrl: string | null;
    }
  ): Promise<PublicUser> {
    const result = await pool.query<
      Omit<UserRow, 'password_hash' | 'google_id'>
    >(
      `
      UPDATE users
      SET
        google_id = COALESCE(google_id, $1),
        avatar_url = COALESCE($2, avatar_url)
      WHERE id = $3
      RETURNING id, name, email, auth_provider, avatar_url, has_seen_tour, created_at
      `,
      [input.googleId, input.avatarUrl, userId]
    );

    return mapPublicUser(result.rows[0]);
  }

  async updateAvatarUrl(
    userId: string,
    avatarUrl: string | null
  ): Promise<PublicUser> {
    const result = await pool.query<
      Omit<UserRow, 'password_hash' | 'google_id'>
    >(
      `
      UPDATE users
      SET avatar_url = $1
      WHERE id = $2
      RETURNING id, name, email, auth_provider, avatar_url, has_seen_tour, created_at
      `,
      [avatarUrl, userId]
    );

    return mapPublicUser(result.rows[0]);
  }

  async markTourCompleted(userId: string): Promise<PublicUser | null> {
    const result = await pool.query<
      Omit<UserRow, 'password_hash' | 'google_id'>
    >(
      `
      UPDATE users
      SET has_seen_tour = TRUE
      WHERE id = $1
      RETURNING id, name, email, auth_provider, avatar_url, has_seen_tour, created_at
      `,
      [userId]
    );

    if (result.rowCount === 0) {
      return null;
    }

    return mapPublicUser(result.rows[0]);
  }

  async createPasswordResetToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `
        UPDATE password_reset_tokens
        SET used_at = NOW()
        WHERE user_id = $1 AND used_at IS NULL
        `,
        [input.userId]
      );
      await client.query(
        `
        INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
        VALUES ($1, $2, $3)
        `,
        [input.userId, input.tokenHash, input.expiresAt]
      );
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async consumePasswordResetTokenAndUpdatePassword(input: {
    tokenHash: string;
    passwordHash: string;
  }): Promise<boolean> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const tokenResult = await client.query<{
        id: string;
        user_id: string;
        expires_at: Date | string;
        used_at: Date | string | null;
      }>(
        `
        SELECT id, user_id, expires_at, used_at
        FROM password_reset_tokens
        WHERE token_hash = $1
        LIMIT 1
        FOR UPDATE
        `,
        [input.tokenHash]
      );

      if (tokenResult.rowCount === 0) {
        await client.query('ROLLBACK');
        return false;
      }

      const row = tokenResult.rows[0];
      const expiresAtMs = new Date(row.expires_at).getTime();
      if (row.used_at !== null || Number.isNaN(expiresAtMs) || expiresAtMs <= Date.now()) {
        await client.query('ROLLBACK');
        return false;
      }

      await client.query(
        `
        UPDATE users
        SET password_hash = $1
        WHERE id = $2
        `,
        [input.passwordHash, row.user_id]
      );

      await client.query(
        `
        UPDATE password_reset_tokens
        SET used_at = NOW()
        WHERE user_id = $1 AND used_at IS NULL
        `,
        [row.user_id]
      );

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
