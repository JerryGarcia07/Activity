export type TaskStatus = 'pending' | 'completed';
export type TaskType = 'single' | 'reusable';

export interface TaskScheduleInstance {
  id: string;
  taskId: string;
  title: string;
  description: string | null;
  taskType: TaskType;
  color: string;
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
  color: string;
  status: TaskStatus;
  createdAt: string;
  scheduledDate: string | null;
  startTime: string | null;
  endTime: string | null;
  schedules: TaskScheduleInstance[];
}

export interface TaskSchedule {
  scheduledDate: string | null;
  startTime: string | null;
  endTime: string | null;
}

export interface CreateScheduleInstanceInput {
  scheduledDate: string;
  startTime: string;
  endTime: string;
  status?: TaskStatus;
}

export interface UpdateScheduleInstanceInput {
  scheduledDate?: string;
  startTime?: string;
  endTime?: string;
  status?: TaskStatus;
}

export interface CreateTaskInput {
  title: string;
  description?: string | null;
  taskType?: TaskType;
  color?: string | null;
  scheduledDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  taskType?: TaskType;
  color?: string | null;
  status?: TaskStatus;
  scheduledDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
}

export interface TaskFilters {
  status?: TaskStatus;
  taskType?: TaskType;
  scheduled?: boolean;
  startDate?: string;
  endDate?: string;
}

export interface ScheduleFilters {
  status?: TaskStatus;
  taskId?: string;
  startDate?: string;
  endDate?: string;
}
