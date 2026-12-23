import { OAuth2Client } from 'google-auth-library';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { pool } from '../src/config/database';
import { runMigrations } from '../src/database/migrate';

const app = createApp();

async function registerUser(name: string, email: string, password = 'password123') {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password,
  });
  expect(res.status).toBe(201);
  return {
    token: res.body.token as string,
    user: res.body.user as { id: string; name: string; email: string },
  };
}

describe('Autenticación JWT y API REST de tareas aislada por usuario', () => {
  beforeAll(async () => {
    await runMigrations();
  });

  beforeEach(async () => {
    await pool.query('TRUNCATE TABLE task_schedules, tasks, users CASCADE');
  });

  afterAll(async () => {
    await pool.end();
  });

  it('verifica la conexión activa con PostgreSQL en /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'connected' });
  });

  it('registra usuarios, rechaza correos duplicados, valida login y protege /api/auth/me', async () => {
    // Registro exitoso (sin exponer password_hash)
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Ana Torres',
      email: 'Ana@Example.com',
      password: 'secretPassword',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeTruthy();
    expect(reg.body.user.email).toBe('ana@example.com');
    expect(reg.body.user.passwordHash).toBeUndefined();
    expect(reg.body.user.password_hash).toBeUndefined();

    // Correo duplicado rechazado con 409
    const dup = await request(app).post('/api/auth/register').send({
      name: 'Otra Ana',
      email: 'ana@example.com',
      password: 'secretPassword',
    });
    expect(dup.status).toBe(409);

    // Contraseña incorrecta -> 401
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'ana@example.com',
      password: 'wrongPassword',
    });
    expect(badLogin.status).toBe(401);

    // Login exitoso
    const okLogin = await request(app).post('/api/auth/login').send({
      email: 'ana@example.com',
      password: 'secretPassword',
    });
    expect(okLogin.status).toBe(200);
    expect(okLogin.body.token).toBeTruthy();

    // /api/auth/me sin token -> 401
    const noTokenMe = await request(app).get('/api/auth/me');
    expect(noTokenMe.status).toBe(401);

    // /api/auth/me con token válido -> 200 (hasSeenTour inicialmente false)
    const okMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${okLogin.body.token}`);
    expect(okMe.status).toBe(200);
    expect(okMe.body.user.name).toBe('Ana Torres');
    expect(okMe.body.user.hasSeenTour).toBe(false);

    // Marcar tutorial como completado -> persiste en PostgreSQL
    const tourRes = await request(app)
      .patch('/api/auth/tour-completed')
      .set('Authorization', `Bearer ${okLogin.body.token}`);
    expect(tourRes.status).toBe(200);
    expect(tourRes.body.user.hasSeenTour).toBe(true);

    const meAfterTour = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${okLogin.body.token}`);
    expect(meAfterTour.body.user.hasSeenTour).toBe(true);
  });

  it('bloquea acceso a /api/tasks sin token y aísla estrictamente las tareas entre usuarios', async () => {
    const unauth = await request(app).get('/api/tasks');
    expect(unauth.status).toBe(401);

    const userA = await registerUser('Usuario A', 'a@example.com');
    const userB = await registerUser('Usuario B', 'b@example.com');

    // Usuario A crea una tarea privada
    const createdByA = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        title: 'Tarea privada de A',
        scheduledDate: '2026-12-22',
        startTime: '09:00',
        endTime: '10:00',
      });
    expect(createdByA.status).toBe(201);
    const taskIdA = createdByA.body.id as string;
    const scheduleIdA = createdByA.body.schedules[0].id as string;

    // Usuario B NO la ve en GET /api/tasks ni en GET /api/tasks/schedules
    const listB = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${userB.token}`);
    expect(listB.status).toBe(200);
    expect(listB.body).toHaveLength(0);

    const schedulesB = await request(app)
      .get('/api/tasks/schedules')
      .set('Authorization', `Bearer ${userB.token}`);
    expect(schedulesB.status).toBe(200);
    expect(schedulesB.body).toHaveLength(0);

    // Usuario B recibe 404 al intentar leer, editar o borrar la tarea/programación de A
    expect(
      (
        await request(app)
          .get(`/api/tasks/${taskIdA}`)
          .set('Authorization', `Bearer ${userB.token}`)
      ).status
    ).toBe(404);
    expect(
      (
        await request(app)
          .put(`/api/tasks/${taskIdA}`)
          .set('Authorization', `Bearer ${userB.token}`)
          .send({ title: 'Intento de hackeo' })
      ).status
    ).toBe(404);
    expect(
      (
        await request(app)
          .delete(`/api/tasks/${taskIdA}`)
          .set('Authorization', `Bearer ${userB.token}`)
      ).status
    ).toBe(404);
    expect(
      (
        await request(app)
          .patch(`/api/tasks/schedules/${scheduleIdA}/status`)
          .set('Authorization', `Bearer ${userB.token}`)
          .send({ status: 'completed' })
      ).status
    ).toBe(404);

    // Usuario A sí sigue viendo su tarea intacta
    const listA = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(listA.status).toBe(200);
    expect(listA.body).toHaveLength(1);
    expect(listA.body[0].title).toBe('Tarea privada de A');
  });

  it('Caso A: crea tareas únicas sin fecha ni horario guardando NULL en PostgreSQL', async () => {
    const user = await registerUser('Carlos', 'carlos@example.com');
    const emptyStrings = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${user.token}`)
      .send({
        title: 'Tarea única sin fecha',
        description: '   ',
        scheduledDate: '',
        startTime: '',
        endTime: '',
      });

    expect(emptyStrings.status).toBe(201);
    expect(emptyStrings.body.taskType).toBe('single');
    expect(emptyStrings.body.status).toBe('pending');
    expect(emptyStrings.body.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(emptyStrings.body.scheduledDate).toBeNull();
    expect(emptyStrings.body.schedules).toHaveLength(0);

    const dbRow = await pool.query(
      'SELECT user_id, description, scheduled_date, start_time, end_time FROM tasks WHERE id = $1',
      [emptyStrings.body.id]
    );
    expect(dbRow.rows[0]).toEqual({
      user_id: user.user.id,
      description: null,
      scheduled_date: null,
      start_time: null,
      end_time: null,
    });
  });

  it('permite crear una tarea reutilizable, programarla múltiples veces e independientemente', async () => {
    const user = await registerUser('Elena', 'elena@example.com');
    const auth = `Bearer ${user.token}`;

    const created = await request(app)
      .post('/api/tasks')
      .set('Authorization', auth)
      .send({
        title: 'Trabajar',
        description: 'Jornada laboral',
        taskType: 'reusable',
      });
    expect(created.status).toBe(201);
    const taskId = created.body.id as string;

    const mon = await request(app)
      .post(`/api/tasks/${taskId}/schedules`)
      .set('Authorization', auth)
      .send({
        scheduledDate: '2026-12-21',
        startTime: '08:00',
        endTime: '12:00',
      });
    const tue = await request(app)
      .post(`/api/tasks/${taskId}/schedules`)
      .set('Authorization', auth)
      .send({
        scheduledDate: '2026-12-22',
        startTime: '09:00',
        endTime: '13:00',
      });

    expect(mon.status).toBe(201);
    expect(tue.status).toBe(201);

    const completeMon = await request(app)
      .patch(`/api/tasks/schedules/${mon.body.id}/status`)
      .set('Authorization', auth)
      .send({ status: 'completed' });
    expect(completeMon.status).toBe(200);

    const fetched = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', auth);
    expect(fetched.body.schedules).toHaveLength(2);
    expect(
      fetched.body.schedules.find((s: { id: string }) => s.id === mon.body.id)
        .status
    ).toBe('completed');
    expect(
      fetched.body.schedules.find((s: { id: string }) => s.id === tue.body.id)
        .status
    ).toBe('pending');
  });

  it('autentica usuarios nuevos con Google, vincula cuentas locales por email y rechaza tokens inválidos', async () => {
    process.env.GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';

    const verifySpy = vi
      .spyOn(OAuth2Client.prototype, 'verifyIdToken')
      .mockImplementation(async (options) => {
        const token = (options as { idToken: string }).idToken;
        if (token === 'valid-new-google-token') {
          return {
            getPayload: () => ({
              sub: 'google-sub-1001',
              email: 'nuevo.google@example.com',
              email_verified: true,
              name: 'Sofía Google',
              picture: 'https://lh3.googleusercontent.com/avatar-sofia.png',
            }),
          } as never;
        }
        if (token === 'valid-link-google-token') {
          return {
            getPayload: () => ({
              sub: 'google-sub-2002',
              email: 'local.existente@example.com',
              email_verified: true,
              name: 'Marco Local',
              picture: 'https://lh3.googleusercontent.com/avatar-marco.png',
            }),
          } as never;
        }
        if (token === 'unverified-email-token') {
          return {
            getPayload: () => ({
              sub: 'google-sub-9999',
              email: 'sin.verificar@example.com',
              email_verified: false,
              name: 'No Verificado',
            }),
          } as never;
        }
        throw new Error('Invalid token');
      });

    try {
      // 1. Nuevo usuario con Google -> se crea con password_hash NULL, authProvider='google', hasSeenTour=false
      const googleReg = await request(app)
        .post('/api/auth/google')
        .send({ credential: 'valid-new-google-token' });
      expect(googleReg.status).toBe(200);
      expect(googleReg.body.token).toBeTruthy();
      expect(googleReg.body.user.email).toBe('nuevo.google@example.com');
      expect(googleReg.body.user.authProvider).toBe('google');
      expect(googleReg.body.user.avatarUrl).toBe(
        'https://lh3.googleusercontent.com/avatar-sofia.png'
      );
      expect(googleReg.body.user.hasSeenTour).toBe(false);

      const dbGoogle = await pool.query(
        'SELECT password_hash, google_id, auth_provider FROM users WHERE id = $1',
        [googleReg.body.user.id]
      );
      expect(dbGoogle.rows[0]).toEqual({
        password_hash: null,
        google_id: 'google-sub-1001',
        auth_provider: 'google',
      });

      // 2. Cuenta solo-Google rechaza login por contraseña con mensaje claro
      const passOnGoogle = await request(app).post('/api/auth/login').send({
        email: 'nuevo.google@example.com',
        password: 'cualquierPassword',
      });
      expect(passOnGoogle.status).toBe(401);
      expect(passOnGoogle.body.error).toMatch(/Google/i);

      // 3. Re-login con mismo google_id devuelve el mismo usuario
      const googleRelogin = await request(app)
        .post('/api/auth/google')
        .send({ credential: 'valid-new-google-token' });
      expect(googleRelogin.status).toBe(200);
      expect(googleRelogin.body.user.id).toBe(googleReg.body.user.id);

      // 4. Cuenta local existente con tarea privada -> se vincula por email sin perder tareas ni contraseña
      const localUser = await registerUser(
        'Marco Local',
        'local.existente@example.com',
        'miPassword123'
      );
      await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${localUser.token}`)
        .send({ title: 'Tarea previa de Marco' });

      const linkedRes = await request(app)
        .post('/api/auth/google')
        .send({ credential: 'valid-link-google-token' });
      expect(linkedRes.status).toBe(200);
      expect(linkedRes.body.user.id).toBe(localUser.user.id);
      expect(linkedRes.body.user.avatarUrl).toBe(
        'https://lh3.googleusercontent.com/avatar-marco.png'
      );

      const tasksAfterLink = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${linkedRes.body.token}`);
      expect(tasksAfterLink.body).toHaveLength(1);
      expect(tasksAfterLink.body[0].title).toBe('Tarea previa de Marco');

      // 5. Email no verificado y token inválido -> 401
      const unverified = await request(app)
        .post('/api/auth/google')
        .send({ credential: 'unverified-email-token' });
      expect(unverified.status).toBe(401);

      const invalid = await request(app)
        .post('/api/auth/google')
        .send({ credential: 'broken-token' });
      expect(invalid.status).toBe(401);
    } finally {
      verifySpy.mockRestore();
      delete process.env.GOOGLE_CLIENT_ID;
    }
  });
});
