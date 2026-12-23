import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middlewares/errorHandler';
import { TaskService } from './task.service';
import {
  createScheduleInstanceSchema,
  createTaskSchema,
  scheduleFiltersSchema,
  scheduleIdParamSchema,
  scheduleTaskSchema,
  taskFiltersSchema,
  updateScheduleInstanceSchema,
  updateStatusSchema,
  updateTaskSchema,
  uuidParamSchema,
} from './task.validation';

function getAuthenticatedUserId(req: Request): string {
  const userId = req.user?.id;
  if (!userId) {
    throw new AppError('Debes iniciar sesión para continuar.', 401);
  }
  return userId;
}

export class TaskController {
  constructor(private readonly service = new TaskService()) {}

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const filters = taskFiltersSchema.parse(req.query);
      const tasks = await this.service.listTasks(userId, filters);
      res.status(200).json(tasks);
    } catch (error) {
      next(error);
    }
  };

  listSchedules = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const filters = scheduleFiltersSchema.parse(req.query);
      const schedules = await this.service.listSchedules(userId, filters);
      res.status(200).json(schedules);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const { id } = uuidParamSchema.parse(req.params);
      const task = await this.service.getTaskById(userId, id);
      res.status(200).json(task);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const payload = createTaskSchema.parse(req.body);
      const created = await this.service.createTask(userId, payload);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const { id } = uuidParamSchema.parse(req.params);
      const payload = updateTaskSchema.parse(req.body);
      const updated = await this.service.updateTask(userId, id, payload);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  schedule = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const { id } = uuidParamSchema.parse(req.params);
      const schedule = scheduleTaskSchema.parse(req.body);
      const updated = await this.service.scheduleTask(userId, id, schedule);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  createScheduleInstance = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const { id } = uuidParamSchema.parse(req.params);
      const payload = createScheduleInstanceSchema.parse(req.body);
      const created = await this.service.createScheduleInstance(
        userId,
        id,
        payload
      );
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  };

  updateScheduleInstance = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const { scheduleId } = scheduleIdParamSchema.parse(req.params);
      const payload = updateScheduleInstanceSchema.parse(req.body);
      const updated = await this.service.updateScheduleInstance(
        userId,
        scheduleId,
        payload
      );
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  updateScheduleInstanceStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const { scheduleId } = scheduleIdParamSchema.parse(req.params);
      const { status } = updateStatusSchema.parse(req.body);
      const updated = await this.service.updateScheduleInstanceStatus(
        userId,
        scheduleId,
        status
      );
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  deleteScheduleInstance = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const { scheduleId } = scheduleIdParamSchema.parse(req.params);
      await this.service.deleteScheduleInstance(userId, scheduleId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  updateStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const { id } = uuidParamSchema.parse(req.params);
      const { status } = updateStatusSchema.parse(req.body);
      const updated = await this.service.updateTaskStatus(userId, id, status);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const { id } = uuidParamSchema.parse(req.params);
      await this.service.deleteTask(userId, id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}
