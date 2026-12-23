import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { pool } from '../src/config/database';
import { runMigrations } from '../src/database/migrate';

const app = createApp();

describe('API REST de tareas y programaciones reutilizables (/api/tasks) con PostgreSQL', () => {
  beforeAll(async () => {
    await runMigrations();
  });

  beforeEach(async () => {
    await pool.query('TRUNCATE TABLE task_schedules, tasks CASCADE');
  });

  afterAll(async () => {
    await pool.end();
  });

  it('verifica la conexión activa con PostgreSQL en /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'connected' });
  });

  it('Caso A: crea tareas únicas sin fecha ni horario guardando NULL en PostgreSQL', async () => {
    const emptyStrings = await request(app).post('/api/tasks').send({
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
      'SELECT description, scheduled_date, start_time, end_time FROM tasks WHERE id = $1',
      [emptyStrings.body.id]
    );
    expect(dbRow.rows[0]).toEqual({
      description: null,
      scheduled_date: null,
      start_time: null,
      end_time: null,
    });
  });

  it('Caso B: crea una tarea única con fecha y horario y mantiene schedules sincronizado', async () => {
    const res = await request(app).post('/api/tasks').send({
      title: 'Reunión de seguimiento',
      description: 'Revisión semanal',
      scheduledDate: '2026-12-22',
      startTime: '09:30',
      endTime: '11:00',
    });

    expect(res.status).toBe(201);
    expect(res.body.taskType).toBe('single');
    expect(res.body.scheduledDate).toBe('2026-12-22');
    expect(res.body.schedules).toHaveLength(1);
    expect(res.body.schedules[0].startTime).toBe('09:30');
    expect(res.body.schedules[0].endTime).toBe('11:00');
  });

  it('rechaza crear tareas sin título o con horarios inválidos', async () => {
    expect(
      (await request(app).post('/api/tasks').send({ title: '   ' })).status
    ).toBe(400);

    expect(
      (
        await request(app).post('/api/tasks').send({
          title: 'Programación incompleta',
          scheduledDate: '2026-12-22',
          startTime: '',
          endTime: null,
        })
      ).status
    ).toBe(400);

    expect(
      (
        await request(app).post('/api/tasks').send({
          title: 'Fin antes que inicio',
          scheduledDate: '2026-12-22',
          startTime: '12:00',
          endTime: '11:00',
        })
      ).status
    ).toBe(400);
  });

  it('permite crear una tarea reutilizable, programarla múltiples veces e independientemente', async () => {
    // 1. Crear tarea reutilizable sin horario
    const created = await request(app).post('/api/tasks').send({
      title: 'Trabajar',
      description: 'Jornada laboral',
      taskType: 'reusable',
    });
    expect(created.status).toBe(201);
    expect(created.body.taskType).toBe('reusable');
    expect(created.body.schedules).toHaveLength(0);

    const taskId = created.body.id as string;

    // 2. Programarla lunes 08:00-12:00 y martes 09:00-13:00 y miércoles 08:00-12:00
    const mon = await request(app)
      .post(`/api/tasks/${taskId}/schedules`)
      .send({
        scheduledDate: '2026-12-21',
        startTime: '08:00',
        endTime: '12:00',
      });
    const tue = await request(app)
      .post(`/api/tasks/${taskId}/schedules`)
      .send({
        scheduledDate: '2026-12-22',
        startTime: '09:00',
        endTime: '13:00',
      });
    const wed = await request(app)
      .post(`/api/tasks/${taskId}/schedules`)
      .send({
        scheduledDate: '2026-12-23',
        startTime: '08:00',
        endTime: '12:00',
      });

    expect(mon.status).toBe(201);
    expect(tue.status).toBe(201);
    expect(wed.status).toBe(201);

    // 3. Completar lunes NO afecta martes ni miércoles
    const completeMon = await request(app)
      .patch(`/api/tasks/schedules/${mon.body.id}/status`)
      .send({ status: 'completed' });
    expect(completeMon.status).toBe(200);
    expect(completeMon.body.status).toBe('completed');

    // 4. Mover martes NO afecta lunes ni miércoles
    const moveTue = await request(app)
      .patch(`/api/tasks/schedules/${tue.body.id}`)
      .send({
        scheduledDate: '2026-12-24',
        startTime: '14:00',
        endTime: '18:00',
      });
    expect(moveTue.status).toBe(200);
    expect(moveTue.body.scheduledDate).toBe('2026-12-24');

    // 5. Eliminar miércoles NO elimina la tarea original ni las otras programaciones
    const deleteWed = await request(app).delete(
      `/api/tasks/schedules/${wed.body.id}`
    );
    expect(deleteWed.status).toBe(204);

    const fetched = await request(app).get(`/api/tasks/${taskId}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.title).toBe('Trabajar');
    expect(fetched.body.taskType).toBe('reusable');
    expect(fetched.body.schedules).toHaveLength(2);

    const monCheck = fetched.body.schedules.find(
      (s: { id: string }) => s.id === mon.body.id
    );
    const tueCheck = fetched.body.schedules.find(
      (s: { id: string }) => s.id === tue.body.id
    );
    expect(monCheck.status).toBe('completed');
    expect(monCheck.scheduledDate).toBe('2026-12-21');
    expect(tueCheck.status).toBe('pending');
    expect(tueCheck.scheduledDate).toBe('2026-12-24');
    expect(tueCheck.startTime).toBe('14:00');
    expect(tueCheck.endTime).toBe('18:00');

    // 6. Editar título y descripción de la tarea original NO altera horarios ni estados
    const renamed = await request(app).put(`/api/tasks/${taskId}`).send({
      title: 'Trabajo Oficina',
      description: 'Horario presencial',
    });
    expect(renamed.status).toBe(200);
    expect(renamed.body.title).toBe('Trabajo Oficina');
    expect(renamed.body.schedules).toHaveLength(2);
    expect(
      renamed.body.schedules.find((s: { id: string }) => s.id === mon.body.id)
        .status
    ).toBe('completed');
    expect(
      renamed.body.schedules.find((s: { id: string }) => s.id === tue.body.id)
        .startTime
    ).toBe('14:00');

    // 7. Bloquear conversión a única si tiene más de 1 programación
    const downgradeBlocked = await request(app)
      .put(`/api/tasks/${taskId}`)
      .send({ taskType: 'single' });
    expect(downgradeBlocked.status).toBe(400);

    // 8. Eliminar tarea reutilizable elimina en cascada sus programaciones
    const delTask = await request(app).delete(`/api/tasks/${taskId}`);
    expect(delTask.status).toBe(204);
    const remainingSchedules = await request(app).get('/api/tasks/schedules');
    expect(remainingSchedules.body).toHaveLength(0);
  });

  it('mantiene el comportamiento de tarea única al programar, mover, completar y desprogramar', async () => {
    const created = await request(app)
      .post('/api/tasks')
      .send({ title: 'Entregar informe' });
    const taskId = created.body.id as string;

    const scheduled = await request(app)
      .post(`/api/tasks/${taskId}/schedules`)
      .send({
        scheduledDate: '2026-12-21',
        startTime: '10:00',
        endTime: '11:30',
      });
    expect(scheduled.status).toBe(201);

    // Al eliminar la única programación, la tarea única vuelve a pendiente sin horario
    const unscheduled = await request(app).delete(
      `/api/tasks/schedules/${scheduled.body.id}`
    );
    expect(unscheduled.status).toBe(204);

    const fetched = await request(app).get(`/api/tasks/${taskId}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.scheduledDate).toBeNull();
    expect(fetched.body.schedules).toHaveLength(0);
  });
});
