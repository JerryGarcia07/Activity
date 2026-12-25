import { OAuth2Client } from 'google-auth-library';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { pool } from '../src/config/database';
import { runMigrations } from '../src/database/migrate';

const app = createApp();

// PNG válido de 1x1 píxel
const VALID_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const VALID_PNG_DATA_URL = `data:image/png;base64,${VALID_PNG_BASE64}`;

async function registerLocalUser(
  name = 'Sofía Pérez',
  email = 'sofia@example.com',
  password = 'password123'
) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password,
  });
  expect(res.status).toBe(201);
  return {
    token: res.body.token as string,
    user: res.body.user as { id: string; name: string; email: string; avatarUrl: string | null },
  };
}

describe('API de Configuración de Usuario (/api/users/me)', () => {
  beforeAll(async () => {
    await runMigrations();
  });

  beforeEach(async () => {
    await pool.query('TRUNCATE TABLE task_schedules, tasks, users CASCADE');
  });

  afterAll(async () => {
    await pool.end();
  });

  it('requiere autenticación JWT en todos los endpoints de /api/users/me', async () => {
    expect((await request(app).patch('/api/users/me').send({ name: 'Nuevo' })).status).toBe(401);
    expect(
      (await request(app).post('/api/users/me/avatar').send({ dataUrl: VALID_PNG_DATA_URL }))
        .status
    ).toBe(401);
    expect((await request(app).delete('/api/users/me/avatar')).status).toBe(401);
    expect(
      (
        await request(app)
          .patch('/api/users/me/password')
          .send({ currentPassword: 'a', newPassword: 'password456' })
      ).status
    ).toBe(401);
    expect((await request(app).delete('/api/users/me')).status).toBe(401);
  });

  it('actualiza el nombre, sube/quita el avatar y valida tamaño y formato', async () => {
    const { token } = await registerLocalUser();

    // Nombre vacío rechazado
    const emptyName = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: '   ' });
    expect(emptyName.status).toBe(400);

    // Actualizar nombre correctamente
    const updated = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Sofía Martínez' });
    expect(updated.status).toBe(200);
    expect(updated.body.user.name).toBe('Sofía Martínez');
    expect(updated.body.user.password_hash).toBeUndefined();
    expect(updated.body.user.passwordHash).toBeUndefined();

    // Formato inválido rechazado
    const badMime = await request(app)
      .post('/api/users/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .send({ dataUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==' });
    expect(badMime.status).toBe(400);

    // Archivo falso con MIME PNG pero bytes inválidos
    const fakePng = await request(app)
      .post('/api/users/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .send({ dataUrl: `data:image/png;base64,${Buffer.from('no-soy-una-imagen-real').toString('base64')}` });
    expect(fakePng.status).toBe(400);

    // Imagen > 2 MB rechazada
    const oversizedBuf = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(2 * 1024 * 1024 + 100),
    ]);
    const tooBig = await request(app)
      .post('/api/users/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .send({ dataUrl: `data:image/png;base64,${oversizedBuf.toString('base64')}` });
    expect(tooBig.status).toBe(400);
    expect(tooBig.body.error).toMatch(/2 MB/i);

    // Subir PNG válido
    const uploaded = await request(app)
      .post('/api/users/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .send({ dataUrl: VALID_PNG_DATA_URL });
    expect(uploaded.status).toBe(200);
    expect(uploaded.body.user.avatarUrl).toBe(VALID_PNG_DATA_URL);

    // Quitar foto
    const removed = await request(app)
      .delete('/api/users/me/avatar')
      .set('Authorization', `Bearer ${token}`);
    expect(removed.status).toBe(200);
    expect(removed.body.user.avatarUrl).toBeNull();
  });

  it('cambia contraseña para usuarios locales y la rechaza para usuarios Google', async () => {
    const { token } = await registerLocalUser('Carlos', 'carlos@example.com', 'oldPass123');

    // Contraseña actual incorrecta
    const wrongCurrent = await request(app)
      .patch('/api/users/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'incorrect', newPassword: 'newPass456' });
    expect(wrongCurrent.status).toBe(400);

    // Nueva contraseña igual a la actual
    const samePass = await request(app)
      .patch('/api/users/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'oldPass123', newPassword: 'oldPass123' });
    expect(samePass.status).toBe(400);

    // Cambio válido
    const changed = await request(app)
      .patch('/api/users/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'oldPass123', newPassword: 'newPass456' });
    expect(changed.status).toBe(200);

    // Antiguo login falla, nuevo login funciona
    expect(
      (
        await request(app)
          .post('/api/auth/login')
          .send({ email: 'carlos@example.com', password: 'oldPass123' })
      ).status
    ).toBe(401);
    expect(
      (
        await request(app)
          .post('/api/auth/login')
          .send({ email: 'carlos@example.com', password: 'newPass456' })
      ).status
    ).toBe(200);

    // Usuario Google no puede cambiar contraseña
    process.env.GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';
    const spy = vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockResolvedValueOnce({
      getPayload: () => ({
        sub: 'google-sub-settings-1',
        email: 'guser@example.com',
        email_verified: true,
        name: 'Google User',
        picture: 'https://example.com/pic.png',
      }),
    } as never);

    const googleRes = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'fake-google-token' });
    spy.mockRestore();

    expect(googleRes.status).toBe(200);
    const googlePassChange = await request(app)
      .patch('/api/users/me/password')
      .set('Authorization', `Bearer ${googleRes.body.token}`)
      .send({ currentPassword: 'anything', newPassword: 'newPass456' });
    expect(googlePassChange.status).toBe(400);
  });

  it('elimina la cuenta y sus tareas asociadas en cascada', async () => {
    const { token, user } = await registerLocalUser('Elena', 'elena@example.com', 'password123');

    const taskRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Tarea de Elena', taskType: 'single' });
    expect(taskRes.status).toBe(201);

    const delRes = await request(app)
      .delete('/api/users/me')
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(204);

    // Usuario y tareas ya no existen
    const usersCount = await pool.query('SELECT COUNT(*)::int AS count FROM users WHERE id = $1', [
      user.id,
    ]);
    const tasksCount = await pool.query(
      'SELECT COUNT(*)::int AS count FROM tasks WHERE user_id = $1',
      [user.id]
    );
    expect(usersCount.rows[0].count).toBe(0);
    expect(tasksCount.rows[0].count).toBe(0);

    // Token antiguo ya no resuelve /api/auth/me
    const meAfter = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meAfter.status).toBe(401);
  });
});
