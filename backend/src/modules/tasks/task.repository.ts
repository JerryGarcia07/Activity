import { PoolClient } from 'pg';
import { pool } from '../../config/database';
import {
  CreateScheduleInstanceInput,
  ScheduleFilters,
  Task,
  TaskFilters,
  TaskScheduleInstance,
  TaskStatus,
  TaskType,
} from './task.types';

const DEFAULT_TASK_COLOR = '#4F46E5';

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  task_type: TaskType;
  color: string | null;
  status: TaskStatus;
  created_at: Date | string;
  scheduled_date: string | null;
  start_time: string | null;
  end_time: string | null;
}

interface ScheduleJoinRow {
  id: string;
  task_id: string;
  title: string;
  description: string | null;
  task_type: TaskType;
  color: string | null;
  scheduled_date: string;
  start_time: string;
  end_time: string;
  status: TaskStatus;
  created_at: Date | string;
}

function toIsoString(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : val;
}

function mapScheduleRow(row: ScheduleJoinRow): TaskScheduleInstance {
  return {
    id: row.id,
    taskId: row.task_id,
    title: row.title,
    description: row.description,
    taskType: row.task_type,
    color: row.color || DEFAULT_TASK_COLOR,
    scheduledDate: row.scheduled_date,
    startTime: row.start_time,
    endTime: row.end_time,
    status: row.status,
    createdAt: toIsoString(row.created_at),
  };
}

function mapRowToTask(row: TaskRow, schedules: TaskScheduleInstance[]): Task {
  const firstSingleSchedule =
    row.task_type === 'single' ? schedules[0] ?? null : null;

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    taskType: row.task_type,
    color: row.color || DEFAULT_TASK_COLOR,
    status: firstSingleSchedule ? firstSingleSchedule.status : row.status,
    createdAt: toIsoString(row.created_at),
    scheduledDate: firstSingleSchedule ? firstSingleSchedule.scheduledDate : null,
    startTime: firstSingleSchedule ? firstSingleSchedule.startTime : null,
    endTime: firstSingleSchedule ? firstSingleSchedule.endTime : null,
    schedules,
  };
}

async function querySchedulesForTasks(
  clientOrPool: { query: PoolClient['query'] },
  taskIds: string[]
): Promise<Map<string, TaskScheduleInstance[]>> {
  const map = new Map<string, TaskScheduleInstance[]>();
  if (taskIds.length === 0) return map;

  const result = await clientOrPool.query<ScheduleJoinRow>(
    `
    SELECT
      ts.id,
      ts.task_id,
      t.title,
      t.description,
      t.task_type,
      t.color,
      ts.scheduled_date,
      ts.start_time,
      ts.end_time,
      ts.status,
      ts.created_at
    FROM task_schedules ts
    INNER JOIN tasks t ON t.id = ts.task_id
    WHERE ts.task_id = ANY($1::uuid[])
    ORDER BY ts.scheduled_date ASC, ts.start_time ASC, ts.created_at ASC
    `,
    [taskIds]
  );

  for (const row of result.rows) {
    const existing = map.get(row.task_id) ?? [];
    existing.push(mapScheduleRow(row));
    map.set(row.task_id, existing);
  }

  return map;
}

export class TaskRepository {
  async findAll(userId: string, filters: TaskFilters = {}): Promise<Task[]> {
    const conditions: string[] = ['t.user_id = $1'];
    const values: unknown[] = [userId];

    if (filters.status) {
      values.push(filters.status);
      const param = `$${values.length}`;
      conditions.push(
        `(
          (t.task_type = 'single' AND (
            (EXISTS (SELECT 1 FROM task_schedules ts WHERE ts.task_id = t.id AND ts.status = ${param}))
            OR (NOT EXISTS (SELECT 1 FROM task_schedules ts WHERE ts.task_id = t.id) AND t.status = ${param})
          ))
          OR (t.task_type = 'reusable' AND (
            t.status = ${param}
            OR EXISTS (SELECT 1 FROM task_schedules ts WHERE ts.task_id = t.id AND ts.status = ${param})
          ))
        )`
      );
    }

    if (filters.taskType) {
      values.push(filters.taskType);
      conditions.push(`t.task_type = $${values.length}`);
    }

    if (filters.scheduled === true) {
      conditions.push(
        `EXISTS (SELECT 1 FROM task_schedules ts WHERE ts.task_id = t.id)`
      );
    } else if (filters.scheduled === false) {
      conditions.push(
        `NOT EXISTS (SELECT 1 FROM task_schedules ts WHERE ts.task_id = t.id)`
      );
    }

    if (filters.startDate) {
      values.push(filters.startDate);
      conditions.push(
        `EXISTS (SELECT 1 FROM task_schedules ts WHERE ts.task_id = t.id AND ts.scheduled_date >= $${values.length})`
      );
    }

    if (filters.endDate) {
      values.push(filters.endDate);
      conditions.push(
        `EXISTS (SELECT 1 FROM task_schedules ts WHERE ts.task_id = t.id AND ts.scheduled_date <= $${values.length})`
      );
    }

    const sql = `
      SELECT t.id, t.title, t.description, t.task_type, t.color, t.status, t.created_at, t.scheduled_date, t.start_time, t.end_time
      FROM tasks t
      WHERE ${conditions.join(' AND ')}
      ORDER BY t.created_at DESC
    `;

    const result = await pool.query<TaskRow>(sql, values);
    const schedulesMap = await querySchedulesForTasks(
      pool,
      result.rows.map((r) => r.id)
    );

    return result.rows.map((row) =>
      mapRowToTask(row, schedulesMap.get(row.id) ?? [])
    );
  }

  async findById(userId: string, id: string): Promise<Task | null> {
    const result = await pool.query<TaskRow>(
      `
      SELECT id, title, description, task_type, color, status, created_at, scheduled_date, start_time, end_time
      FROM tasks
      WHERE id = $1 AND user_id = $2
      `,
      [id, userId]
    );

    if (result.rowCount === 0) {
      return null;
    }

    const schedulesMap = await querySchedulesForTasks(pool, [id]);
    return mapRowToTask(result.rows[0], schedulesMap.get(id) ?? []);
  }

  async findSchedules(
    userId: string,
    filters: ScheduleFilters = {}
  ): Promise<TaskScheduleInstance[]> {
    const conditions: string[] = ['t.user_id = $1'];
    const values: unknown[] = [userId];

    if (filters.status) {
      values.push(filters.status);
      conditions.push(`ts.status = $${values.length}`);
    }

    if (filters.taskId) {
      values.push(filters.taskId);
      conditions.push(`ts.task_id = $${values.length}`);
    }

    if (filters.startDate) {
      values.push(filters.startDate);
      conditions.push(`ts.scheduled_date >= $${values.length}`);
    }

    if (filters.endDate) {
      values.push(filters.endDate);
      conditions.push(`ts.scheduled_date <= $${values.length}`);
    }

    const result = await pool.query<ScheduleJoinRow>(
      `
      SELECT
        ts.id,
        ts.task_id,
        t.title,
        t.description,
        t.task_type,
        t.color,
        ts.scheduled_date,
        ts.start_time,
        ts.end_time,
        ts.status,
        ts.created_at
      FROM task_schedules ts
      INNER JOIN tasks t ON t.id = ts.task_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY ts.scheduled_date ASC, ts.start_time ASC, ts.created_at ASC
      `,
      values
    );

    return result.rows.map(mapScheduleRow);
  }

  async findScheduleById(
    userId: string,
    scheduleId: string
  ): Promise<TaskScheduleInstance | null> {
    const result = await pool.query<ScheduleJoinRow>(
      `
      SELECT
        ts.id,
        ts.task_id,
        t.title,
        t.description,
        t.task_type,
        t.color,
        ts.scheduled_date,
        ts.start_time,
        ts.end_time,
        ts.status,
        ts.created_at
      FROM task_schedules ts
      INNER JOIN tasks t ON t.id = ts.task_id
      WHERE ts.id = $1 AND t.user_id = $2
      `,
      [scheduleId, userId]
    );

    if (result.rowCount === 0) return null;
    return mapScheduleRow(result.rows[0]);
  }

  async create(
    userId: string,
    input: {
      title: string;
      description: string | null;
      taskType: TaskType;
      color: string;
      scheduledDate: string | null;
      startTime: string | null;
      endTime: string | null;
    }
  ): Promise<Task> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const legacyDate =
        input.taskType === 'single' ? input.scheduledDate : null;
      const legacyStart = input.taskType === 'single' ? input.startTime : null;
      const legacyEnd = input.taskType === 'single' ? input.endTime : null;

      const taskResult = await client.query<TaskRow>(
        `
        INSERT INTO tasks (user_id, title, description, task_type, color, status, scheduled_date, start_time, end_time)
        VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7, $8)
        RETURNING id, title, description, task_type, color, status, created_at, scheduled_date, start_time, end_time
        `,
        [
          userId,
          input.title,
          input.description,
          input.taskType,
          input.color,
          legacyDate,
          legacyStart,
          legacyEnd,
        ]
      );

      const createdTask = taskResult.rows[0];
      let schedules: TaskScheduleInstance[] = [];

      if (input.scheduledDate && input.startTime && input.endTime) {
        await client.query(
          `
          INSERT INTO task_schedules (task_id, scheduled_date, start_time, end_time, status)
          VALUES ($1, $2, $3, $4, 'pending')
          `,
          [createdTask.id, input.scheduledDate, input.startTime, input.endTime]
        );
        const schedulesMap = await querySchedulesForTasks(client, [
          createdTask.id,
        ]);
        schedules = schedulesMap.get(createdTask.id) ?? [];
      }

      await client.query('COMMIT');
      return mapRowToTask(createdTask, schedules);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async updateTaskDefinition(
    userId: string,
    id: string,
    data: {
      title: string;
      description: string | null;
      taskType: TaskType;
      color: string;
      status: TaskStatus;
      updateSingleSchedule?: {
        scheduledDate: string | null;
        startTime: string | null;
        endTime: string | null;
      };
      syncSingleStatus?: boolean;
    }
  ): Promise<Task | null> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const existingRes = await client.query<TaskRow>(
        `SELECT id, title, description, task_type, color, status, created_at, scheduled_date, start_time, end_time FROM tasks WHERE id = $1 AND user_id = $2`,
        [id, userId]
      );
      if (existingRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      let legacyDate = existingRes.rows[0].scheduled_date;
      let legacyStart = existingRes.rows[0].start_time;
      let legacyEnd = existingRes.rows[0].end_time;

      if (data.taskType === 'reusable') {
        legacyDate = null;
        legacyStart = null;
        legacyEnd = null;
      } else if (data.updateSingleSchedule) {
        const { scheduledDate, startTime, endTime } = data.updateSingleSchedule;
        legacyDate = scheduledDate;
        legacyStart = startTime;
        legacyEnd = endTime;

        const existingScheduleRes = await client.query<{ id: string }>(
          `SELECT id FROM task_schedules WHERE task_id = $1 ORDER BY created_at ASC LIMIT 1`,
          [id]
        );

        if (scheduledDate && startTime && endTime) {
          if (existingScheduleRes.rowCount && existingScheduleRes.rowCount > 0) {
            await client.query(
              `
              UPDATE task_schedules
              SET scheduled_date = $1, start_time = $2, end_time = $3, status = $4
              WHERE id = $5
              `,
              [
                scheduledDate,
                startTime,
                endTime,
                data.status,
                existingScheduleRes.rows[0].id,
              ]
            );
          } else {
            await client.query(
              `
              INSERT INTO task_schedules (task_id, scheduled_date, start_time, end_time, status)
              VALUES ($1, $2, $3, $4, $5)
              `,
              [id, scheduledDate, startTime, endTime, data.status]
            );
          }
        } else if (
          existingScheduleRes.rowCount &&
          existingScheduleRes.rowCount > 0
        ) {
          await client.query(`DELETE FROM task_schedules WHERE task_id = $1`, [
            id,
          ]);
        }
      } else if (data.syncSingleStatus) {
        await client.query(
          `UPDATE task_schedules SET status = $1 WHERE task_id = $2`,
          [data.status, id]
        );
      }

      if (data.taskType === 'single' && !data.updateSingleSchedule) {
        const existingSingleSchedule = await client.query<{
          scheduled_date: string;
          start_time: string;
          end_time: string;
        }>(
          `SELECT scheduled_date, start_time, end_time FROM task_schedules WHERE task_id = $1 ORDER BY created_at ASC LIMIT 1`,
          [id]
        );
        if (
          existingSingleSchedule.rowCount &&
          existingSingleSchedule.rowCount > 0
        ) {
          legacyDate = existingSingleSchedule.rows[0].scheduled_date;
          legacyStart = existingSingleSchedule.rows[0].start_time;
          legacyEnd = existingSingleSchedule.rows[0].end_time;
        } else {
          legacyDate = null;
          legacyStart = null;
          legacyEnd = null;
        }
      }

      const taskRes = await client.query<TaskRow>(
        `
        UPDATE tasks
        SET
          title = $1,
          description = $2,
          task_type = $3,
          color = $4,
          status = $5,
          scheduled_date = $6,
          start_time = $7,
          end_time = $8
        WHERE id = $9 AND user_id = $10
        RETURNING id, title, description, task_type, color, status, created_at, scheduled_date, start_time, end_time
        `,
        [
          data.title,
          data.description,
          data.taskType,
          data.color,
          data.status,
          legacyDate,
          legacyStart,
          legacyEnd,
          id,
          userId,
        ]
      );

      const schedulesMap = await querySchedulesForTasks(client, [id]);
      await client.query('COMMIT');
      return mapRowToTask(taskRes.rows[0], schedulesMap.get(id) ?? []);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async createScheduleInstance(
    userId: string,
    task: Task,
    input: Required<CreateScheduleInstanceInput>
  ): Promise<TaskScheduleInstance> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      let scheduleId: string;

      if (task.taskType === 'single') {
        const existingRes = await client.query<{ id: string }>(
          `SELECT id FROM task_schedules WHERE task_id = $1 ORDER BY created_at ASC LIMIT 1`,
          [task.id]
        );

        if (existingRes.rowCount && existingRes.rowCount > 0) {
          scheduleId = existingRes.rows[0].id;
          await client.query(
            `
            UPDATE task_schedules
            SET scheduled_date = $1, start_time = $2, end_time = $3, status = $4
            WHERE id = $5
            `,
            [
              input.scheduledDate,
              input.startTime,
              input.endTime,
              input.status,
              scheduleId,
            ]
          );
        } else {
          const inserted = await client.query<{ id: string }>(
            `
            INSERT INTO task_schedules (task_id, scheduled_date, start_time, end_time, status)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id
            `,
            [
              task.id,
              input.scheduledDate,
              input.startTime,
              input.endTime,
              input.status,
            ]
          );
          scheduleId = inserted.rows[0].id;
        }

        await client.query(
          `
          UPDATE tasks
          SET scheduled_date = $1, start_time = $2, end_time = $3, status = $4
          WHERE id = $5 AND user_id = $6
          `,
          [
            input.scheduledDate,
            input.startTime,
            input.endTime,
            input.status,
            task.id,
            userId,
          ]
        );
      } else {
        const inserted = await client.query<{ id: string }>(
          `
          INSERT INTO task_schedules (task_id, scheduled_date, start_time, end_time, status)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING id
          `,
          [
            task.id,
            input.scheduledDate,
            input.startTime,
            input.endTime,
            input.status,
          ]
        );
        scheduleId = inserted.rows[0].id;
      }

      const fullRow = await client.query<ScheduleJoinRow>(
        `
        SELECT
          ts.id,
          ts.task_id,
          t.title,
          t.description,
          t.task_type,
          t.color,
          ts.scheduled_date,
          ts.start_time,
          ts.end_time,
          ts.status,
          ts.created_at
        FROM task_schedules ts
        INNER JOIN tasks t ON t.id = ts.task_id
        WHERE ts.id = $1 AND t.user_id = $2
        `,
        [scheduleId, userId]
      );

      await client.query('COMMIT');
      return mapScheduleRow(fullRow.rows[0]);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async updateScheduleInstance(
    userId: string,
    scheduleId: string,
    data: {
      scheduledDate: string;
      startTime: string;
      endTime: string;
      status: TaskStatus;
    }
  ): Promise<TaskScheduleInstance | null> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const updated = await client.query<{ task_id: string }>(
        `
        UPDATE task_schedules ts
        SET scheduled_date = $1, start_time = $2, end_time = $3, status = $4
        FROM tasks t
        WHERE ts.id = $5 AND ts.task_id = t.id AND t.user_id = $6
        RETURNING ts.task_id
        `,
        [
          data.scheduledDate,
          data.startTime,
          data.endTime,
          data.status,
          scheduleId,
          userId,
        ]
      );

      if (updated.rowCount === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      const taskId = updated.rows[0].task_id;
      const taskTypeRes = await client.query<{ task_type: TaskType }>(
        `SELECT task_type FROM tasks WHERE id = $1 AND user_id = $2`,
        [taskId, userId]
      );

      if (taskTypeRes.rows[0]?.task_type === 'single') {
        await client.query(
          `
          UPDATE tasks
          SET scheduled_date = $1, start_time = $2, end_time = $3, status = $4
          WHERE id = $5 AND user_id = $6
          `,
          [
            data.scheduledDate,
            data.startTime,
            data.endTime,
            data.status,
            taskId,
            userId,
          ]
        );
      }

      const fullRow = await client.query<ScheduleJoinRow>(
        `
        SELECT
          ts.id,
          ts.task_id,
          t.title,
          t.description,
          t.task_type,
          t.color,
          ts.scheduled_date,
          ts.start_time,
          ts.end_time,
          ts.status,
          ts.created_at
        FROM task_schedules ts
        INNER JOIN tasks t ON t.id = ts.task_id
        WHERE ts.id = $1 AND t.user_id = $2
        `,
        [scheduleId, userId]
      );

      await client.query('COMMIT');
      return mapScheduleRow(fullRow.rows[0]);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async deleteScheduleInstance(
    userId: string,
    scheduleId: string
  ): Promise<boolean> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const deleted = await client.query<{ task_id: string }>(
        `
        DELETE FROM task_schedules ts
        USING tasks t
        WHERE ts.id = $1 AND ts.task_id = t.id AND t.user_id = $2
        RETURNING ts.task_id
        `,
        [scheduleId, userId]
      );

      if (deleted.rowCount === 0) {
        await client.query('ROLLBACK');
        return false;
      }

      const taskId = deleted.rows[0].task_id;
      const taskTypeRes = await client.query<{ task_type: TaskType }>(
        `SELECT task_type FROM tasks WHERE id = $1 AND user_id = $2`,
        [taskId, userId]
      );

      if (taskTypeRes.rows[0]?.task_type === 'single') {
        await client.query(
          `
          UPDATE tasks
          SET scheduled_date = NULL, start_time = NULL, end_time = NULL
          WHERE id = $1 AND user_id = $2
          `,
          [taskId, userId]
        );
      }

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async delete(userId: string, id: string): Promise<boolean> {
    const result = await pool.query(
      'DELETE FROM tasks WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    return (result.rowCount ?? 0) > 0;
  }
}
