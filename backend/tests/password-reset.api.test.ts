import crypto from 'crypto';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { pool } from '../src/config/database';
import { runMigrations } from '../src/database/migrate';
import * as emailService from '../src/modules/auth/email.service';

const app = createApp();

describe('Flujo de recuperación de contraseña (/api/auth/forgot-password & /reset-password)', () => {
  beforeAll(async () => {
    await runMigrations();
  });

  beforeEach(async () => {
    await pool.query(
      'TRUNCATE TABLE password_reset_tokens, task_schedules, tasks, users CASCADE'
    );
  });

  afterAll(async () => {
    await pool.end();
  });

  it('responde 200 genérico aunque el correo no exista (anti-enumeración)', async () => {
    const emailSpy = vi.spyOn(emailService, 'sendPasswordResetEmail');

    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'noexiste@example.com' });

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/si el correo está registrado/i);
    expect(emailSpy).not.toHaveBeenCalled();

    emailSpy.mockRestore();
  });

  it('genera token SHA-256, permite restablecer la contraseña e impide reutilizar o usar token expirado', async () => {
    let capturedResetUrl = '';
    const emailSpy = vi
      .spyOn(emailService, 'sendPasswordResetEmail')
      .mockImplementationOnce(async ({ resetUrl }) => {
        capturedResetUrl = resetUrl;
      });

    // 1. Registrar usuario local
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Marco Polo',
      email: 'marco@example.com',
      password: 'oldPassword123',
    });
    expect(reg.status).toBe(201);

    // 2. Solicitar recuperación
    const forgot = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'marco@example.com' });
    expect(forgot.status).toBe(200);
    expect(forgot.body.message).toMatch(/si el correo está registrado/i);
    expect(capturedResetUrl).toContain('/reset-password?token=');

    const parsedUrl = new URL(capturedResetUrl);
    const rawToken = parsedUrl.searchParams.get('token')!;
    expect(rawToken.length).toBe(64); // 32 bytes hex

    // Confirmar que en BD se guarda solo el hash SHA-256 (nunca el token en claro)
    const tokenRows = await pool.query<{ token_hash: string; used_at: Date | null }>(
      'SELECT token_hash, used_at FROM password_reset_tokens'
    );
    expect(tokenRows.rowCount).toBe(1);
    const expectedHash = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');
    expect(tokenRows.rows[0].token_hash).toBe(expectedHash);
    expect(tokenRows.rows[0].token_hash).not.toBe(rawToken);
    expect(tokenRows.rows[0].used_at).toBeNull();

    // 3. Restablecer contraseña con token válido
    const resetOk = await request(app).post('/api/auth/reset-password').send({
      token: rawToken,
      password: 'newSecurePassword456',
    });
    expect(resetOk.status).toBe(200);

    // 4. Token ya marcado como usado: no puede reutilizarse
    const reuse = await request(app).post('/api/auth/reset-password').send({
      token: rawToken,
      password: 'anotherPassword789',
    });
    expect(reuse.status).toBe(400);

    // 5. Login con contraseña antigua falla; con la nueva funciona
    expect(
      (
        await request(app)
          .post('/api/auth/login')
          .send({ email: 'marco@example.com', password: 'oldPassword123' })
      ).status
    ).toBe(401);
    expect(
      (
        await request(app)
          .post('/api/auth/login')
          .send({ email: 'marco@example.com', password: 'newSecurePassword456' })
      ).status
    ).toBe(200);

    // 6. Token expirado es rechazado con 400
    const expiredRaw = crypto.randomBytes(32).toString('hex');
    const expiredHash = crypto
      .createHash('sha256')
      .update(expiredRaw)
      .digest('hex');
    await pool.query(
      `
      INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
      VALUES ($1, $2, NOW() - INTERVAL '5 minutes')
      `,
      [reg.body.user.id, expiredHash]
    );
    const expiredRes = await request(app).post('/api/auth/reset-password').send({
      token: expiredRaw,
      password: 'validNewPassword99',
    });
    expect(expiredRes.status).toBe(400);

    emailSpy.mockRestore();
  });
});
