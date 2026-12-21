import { AppError } from '../../middlewares/errorHandler';
import { validateScheduleConsistency } from './task.domain';
import { TaskRepository } from './task.repository';
import {
  CreateScheduleInstanceInput,
  CreateTaskInput,
  ScheduleFilters,
  Task,
  TaskFilters,
  TaskSchedule,
  TaskScheduleInstance,
  TaskStatus,
  UpdateScheduleInstanceInput,
  UpdateTaskInput,
} from './task.types';

function normalizeNullableField(value?: string | null): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export class TaskService {
  constructor(private readonly repository = new TaskRepository()) {}

  async listTasks(filters: TaskFilters = {}): Promise<Task[]> {
    if (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    ) {
      throw new AppError(
        'La fecha inicial de búsqueda no puede ser posterior a la fecha final.',
        400
      );
    }
    return this.repository.findAll(filters);
  }

  async listSchedules(
    filters: ScheduleFilters = {}
  ): Promise<TaskScheduleInstance[]> {
    if (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    ) {
      throw new AppError(
        'La fecha inicial de búsqueda no puede ser posterior a la fecha final.',
        400
      );
    }
    return this.repository.findSchedules(filters);
  }

  async getTaskById(id: string): Promise<Task> {
    const task = await this.repository.findById(id);
    if (!task) {
      throw new AppError('La tarea solicitada no existe.', 404);
    }
    return task;
  }

  async getScheduleById(scheduleId: string): Promise<TaskScheduleInstance> {
    const instance = await this.repository.findScheduleById(scheduleId);
    if (!instance) {
      throw new AppError('La programación solicitada no existe.', 404);
    }
    return instance;
  }

  async createTask(input: CreateTaskInput): Promise<Task> {
    const schedule: TaskSchedule = {
      scheduledDate: normalizeNullableField(input.scheduledDate),
      startTime: normalizeNullableField(input.startTime),
      endTime: normalizeNullableField(input.endTime),
    };

    validateScheduleConsistency(schedule);

    return this.repository.create({
      title: input.title.trim(),
      description: normalizeNullableField(input.description),
      taskType: input.taskType ?? 'single',
      scheduledDate: schedule.scheduledDate,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
    });
  }

  async updateTask(id: string, input: UpdateTaskInput): Promise<Task> {
    const existing = await this.getTaskById(id);
    const nextType = input.taskType ?? existing.taskType;

    if (
      existing.taskType === 'reusable' &&
      nextType === 'single' &&
      existing.schedules.length > 1
    ) {
      throw new AppError(
        `No puedes convertir a tarea única mientras tenga ${existing.schedules.length} programaciones asociadas. Elimina las programaciones extra primero.`,
        400
      );
    }

    const hasScheduleMutation =
      input.scheduledDate !== undefined ||
      input.startTime !== undefined ||
      input.endTime !== undefined;

    let updateSingleSchedule:
      | {
          scheduledDate: string | null;
          startTime: string | null;
          endTime: string | null;
        }
      | undefined;

    if (nextType === 'single' && hasScheduleMutation) {
      const nextSchedule: TaskSchedule = {
        scheduledDate:
          input.scheduledDate !== undefined
            ? normalizeNullableField(input.scheduledDate)
            : existing.scheduledDate,
        startTime:
          input.startTime !== undefined
            ? normalizeNullableField(input.startTime)
            : existing.startTime,
        endTime:
          input.endTime !== undefined
            ? normalizeNullableField(input.endTime)
            : existing.endTime,
      };
      validateScheduleConsistency(nextSchedule);
      updateSingleSchedule = nextSchedule;
    }

    const updated = await this.repository.updateTaskDefinition(id, {
      title: input.title !== undefined ? input.title.trim() : existing.title,
      description:
        input.description !== undefined
          ? normalizeNullableField(input.description)
          : existing.description,
      taskType: nextType,
      status:
        nextType === 'single'
          ? (input.status ?? existing.status)
          : existing.status,
      updateSingleSchedule,
      syncSingleStatus: nextType === 'single' && input.status !== undefined,
    });

    if (!updated) {
      throw new AppError('La tarea solicitada no existe.', 404);
    }

    return updated;
  }

  async scheduleTask(id: string, schedule: TaskSchedule): Promise<Task> {
    const normalized: TaskSchedule = {
      scheduledDate: normalizeNullableField(schedule.scheduledDate),
      startTime: normalizeNullableField(schedule.startTime),
      endTime: normalizeNullableField(schedule.endTime),
    };
    validateScheduleConsistency(normalized);

    const existing = await this.getTaskById(id);

    if (existing.taskType === 'reusable') {
      if (
        normalized.scheduledDate &&
        normalized.startTime &&
        normalized.endTime
      ) {
        await this.repository.createScheduleInstance(existing, {
          scheduledDate: normalized.scheduledDate,
          startTime: normalized.startTime,
          endTime: normalized.endTime,
          status: 'pending',
        });
      }
      return this.getTaskById(id);
    }

    return this.updateTask(id, normalized);
  }

  async createScheduleInstance(
    taskId: string,
    input: CreateScheduleInstanceInput
  ): Promise<TaskScheduleInstance> {
    const task = await this.getTaskById(taskId);
    const normalized: TaskSchedule = {
      scheduledDate: normalizeNullableField(input.scheduledDate),
      startTime: normalizeNullableField(input.startTime),
      endTime: normalizeNullableField(input.endTime),
    };

    if (
      !normalized.scheduledDate ||
      !normalized.startTime ||
      !normalized.endTime
    ) {
      throw new AppError(
        'Para programar una tarea se requieren fecha programada, hora de inicio y hora de finalización.',
        400
      );
    }

    validateScheduleConsistency(normalized);

    return this.repository.createScheduleInstance(task, {
      scheduledDate: normalized.scheduledDate,
      startTime: normalized.startTime,
      endTime: normalized.endTime,
      status:
        input.status ?? (task.taskType === 'single' ? task.status : 'pending'),
    });
  }

  async updateScheduleInstance(
    scheduleId: string,
    input: UpdateScheduleInstanceInput
  ): Promise<TaskScheduleInstance> {
    const existing = await this.getScheduleById(scheduleId);

    const nextDate = input.scheduledDate ?? existing.scheduledDate;
    const nextStart = input.startTime ?? existing.startTime;
    const nextEnd = input.endTime ?? existing.endTime;
    const nextStatus = input.status ?? existing.status;

    validateScheduleConsistency({
      scheduledDate: nextDate,
      startTime: nextStart,
      endTime: nextEnd,
    });

    const updated = await this.repository.updateScheduleInstance(scheduleId, {
      scheduledDate: nextDate,
      startTime: nextStart,
      endTime: nextEnd,
      status: nextStatus,
    });

    if (!updated) {
      throw new AppError('La programación solicitada no existe.', 404);
    }

    return updated;
  }

  async updateScheduleInstanceStatus(
    scheduleId: string,
    status: TaskStatus
  ): Promise<TaskScheduleInstance> {
    return this.updateScheduleInstance(scheduleId, { status });
  }

  async deleteScheduleInstance(scheduleId: string): Promise<void> {
    const deleted = await this.repository.deleteScheduleInstance(scheduleId);
    if (!deleted) {
      throw new AppError('La programación solicitada no existe.', 404);
    }
  }

  async updateTaskStatus(id: string, status: TaskStatus): Promise<Task> {
    return this.updateTask(id, { status });
  }

  async deleteTask(id: string): Promise<void> {
    const deleted = await this.repository.delete(id);
    if (!deleted) {
      throw new AppError('La tarea solicitada no existe.', 404);
    }
  }
}
