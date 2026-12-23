import {
  CreateScheduleInstancePayload,
  CreateTaskPayload,
  ScheduleTaskPayload,
  Task,
  TaskScheduleInstance,
  TaskStatus,
  UpdateScheduleInstancePayload,
  UpdateTaskPayload,
} from '../types/task';
import { apiRequest } from './httpClient';

export const tasksApi = {
  list(): Promise<Task[]> {
    return apiRequest<Task[]>('/tasks');
  },

  create(payload: CreateTaskPayload): Promise<Task> {
    return apiRequest<Task>('/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: UpdateTaskPayload): Promise<Task> {
    return apiRequest<Task>(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  schedule(id: string, payload: ScheduleTaskPayload): Promise<Task> {
    return apiRequest<Task>(`/tasks/${id}/schedule`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  createScheduleInstance(
    taskId: string,
    payload: CreateScheduleInstancePayload
  ): Promise<TaskScheduleInstance> {
    return apiRequest<TaskScheduleInstance>(`/tasks/${taskId}/schedules`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateScheduleInstance(
    scheduleId: string,
    payload: UpdateScheduleInstancePayload
  ): Promise<TaskScheduleInstance> {
    return apiRequest<TaskScheduleInstance>(`/tasks/schedules/${scheduleId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  updateScheduleInstanceStatus(
    scheduleId: string,
    status: TaskStatus
  ): Promise<TaskScheduleInstance> {
    return apiRequest<TaskScheduleInstance>(
      `/tasks/schedules/${scheduleId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
  },

  deleteScheduleInstance(scheduleId: string): Promise<void> {
    return apiRequest<void>(`/tasks/schedules/${scheduleId}`, {
      method: 'DELETE',
    });
  },

  updateStatus(id: string, status: TaskStatus): Promise<Task> {
    return apiRequest<Task>(`/tasks/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  remove(id: string): Promise<void> {
    return apiRequest<void>(`/tasks/${id}`, {
      method: 'DELETE',
    });
  },
};
