import { Router } from 'express';
import { TaskController } from './task.controller';

const taskRouter = Router();
const controller = new TaskController();

// Rutas de programaciones (instancias individuales) antes de /:id
taskRouter.get('/schedules', controller.listSchedules);
taskRouter.patch('/schedules/:scheduleId', controller.updateScheduleInstance);
taskRouter.patch(
  '/schedules/:scheduleId/status',
  controller.updateScheduleInstanceStatus
);
taskRouter.delete('/schedules/:scheduleId', controller.deleteScheduleInstance);

// Rutas de definiciones de tareas
taskRouter.get('/', controller.list);
taskRouter.get('/:id', controller.getById);
taskRouter.post('/', controller.create);
taskRouter.put('/:id', controller.update);
taskRouter.post('/:id/schedules', controller.createScheduleInstance);
taskRouter.patch('/:id/schedule', controller.schedule);
taskRouter.patch('/:id/status', controller.updateStatus);
taskRouter.delete('/:id', controller.delete);

export { taskRouter };
