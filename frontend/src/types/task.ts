export type TaskStatus = 'pending' | 'completed';
export type TaskType = 'single' | 'reusable';

export interface TaskScheduleInstance {
  id: string;
  taskId: string;
  title: string;
  description: string | null;
  taskType: TaskType;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  status: TaskStatus;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  taskType: TaskType;
  status: TaskStatus;
  createdAt: string;
  scheduledDate: string | null;
  startTime: string | null;
  endTime: string | null;
  schedules: TaskScheduleInstance[];
}

export interface CreateTaskPayload {
  title: string;
  description?: string | null;
  taskType?: TaskType;
  scheduledDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string | null;
  taskType?: TaskType;
  status?: TaskStatus;
  scheduledDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
}

export interface ScheduleTaskPayload {
  scheduledDate: string | null;
  startTime: string | null;
  endTime: string | null;
}

export interface CreateScheduleInstancePayload {
  scheduledDate: string;
  startTime: string;
  endTime: string;
  status?: TaskStatus;
}

export interface UpdateScheduleInstancePayload {
  scheduledDate?: string;
  startTime?: string;
  endTime?: string;
  status?: TaskStatus;
}

export type ActiveSection = 'planner' | 'tasks';
