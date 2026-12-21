import { NextFunction, Request, Response } from 'express';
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

export class TaskController {
  constructor(private readonly service = new TaskService()) {}

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters = taskFiltersSchema.parse(req.query);
      const tasks = await this.service.listTasks(filters);
      res.status(200).json(tasks);
    } catch (error) {
      next(error);
    }
  };

  listSchedules = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters = scheduleFiltersSchema.parse(req.query);
      const schedules = await this.service.listSchedules(filters);
      res.status(200).json(schedules);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = uuidParamSchema.parse(req.params);
      const task = await this.service.getTaskById(id);
      res.status(200).json(task);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = createTaskSchema.parse(req.body);
      const created = await this.service.createTask(payload);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = uuidParamSchema.parse(req.params);
      const payload = updateTaskSchema.parse(req.body);
      const updated = await this.service.updateTask(id, payload);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  schedule = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = uuidParamSchema.parse(req.params);
      const schedule = scheduleTaskSchema.parse(req.body);
      const updated = await this.service.scheduleTask(id, schedule);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  createScheduleInstance = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = uuidParamSchema.parse(req.params);
      const payload = createScheduleInstanceSchema.parse(req.body);
      const created = await this.service.createScheduleInstance(id, payload);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  };

  updateScheduleInstance = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { scheduleId } = scheduleIdParamSchema.parse(req.params);
      const payload = updateScheduleInstanceSchema.parse(req.body);
      const updated = await this.service.updateScheduleInstance(scheduleId, payload);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  updateScheduleInstanceStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { scheduleId } = scheduleIdParamSchema.parse(req.params);
      const { status } = updateStatusSchema.parse(req.body);
      const updated = await this.service.updateScheduleInstanceStatus(scheduleId, status);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  deleteScheduleInstance = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { scheduleId } = scheduleIdParamSchema.parse(req.params);
      await this.service.deleteScheduleInstance(scheduleId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  updateStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = uuidParamSchema.parse(req.params);
      const { status } = updateStatusSchema.parse(req.body);
      const updated = await this.service.updateTaskStatus(id, status);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = uuidParamSchema.parse(req.params);
      await this.service.deleteTask(id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}
