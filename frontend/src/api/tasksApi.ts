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

const CONFIGURED_API_URL = import.meta.env.VITE_API_URL as string | undefined;
const PRIMARY_API_BASE = CONFIGURED_API_URL || '/api';
const DIRECT_FALLBACK_API_BASE = 'http://localhost:3001/api';

async function performFetch(url: string, options?: RequestInit): Promise<Response> {
  return fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  });
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await performFetch(`${PRIMARY_API_BASE}${path}`, options);
    if (
      !CONFIGURED_API_URL &&
      (response.status === 502 || response.status === 504)
    ) {
      response = await performFetch(`${DIRECT_FALLBACK_API_BASE}${path}`, options);
    }
  } catch (networkError) {
    if (!CONFIGURED_API_URL) {
      try {
        response = await performFetch(`${DIRECT_FALLBACK_API_BASE}${path}`, options);
      } catch {
        throw new Error(
          'No se pudo conectar con el servidor backend (puerto 3001). Verifica que el backend esté en ejecución.'
        );
      }
    } else {
      throw networkError instanceof Error
        ? networkError
        : new Error('No se pudo conectar con el servidor backend.');
    }
  }

  if (!response.ok) {
    let errorMessage = 'No se pudo completar la operación con el servidor.';
    try {
      const errorData = (await response.json()) as { error?: string };
      if (errorData?.error) {
        errorMessage = errorData.error;
      }
    } catch {
      // Ignorar cuerpo no JSON
    }
    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const tasksApi = {
  list(): Promise<Task[]> {
    return request<Task[]>('/tasks');
  },

  create(payload: CreateTaskPayload): Promise<Task> {
    return request<Task>('/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: UpdateTaskPayload): Promise<Task> {
    return request<Task>(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  schedule(id: string, payload: ScheduleTaskPayload): Promise<Task> {
    return request<Task>(`/tasks/${id}/schedule`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  createScheduleInstance(
    taskId: string,
    payload: CreateScheduleInstancePayload
  ): Promise<TaskScheduleInstance> {
    return request<TaskScheduleInstance>(`/tasks/${taskId}/schedules`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateScheduleInstance(
    scheduleId: string,
    payload: UpdateScheduleInstancePayload
  ): Promise<TaskScheduleInstance> {
    return request<TaskScheduleInstance>(`/tasks/schedules/${scheduleId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  updateScheduleInstanceStatus(
    scheduleId: string,
    status: TaskStatus
  ): Promise<TaskScheduleInstance> {
    return request<TaskScheduleInstance>(
      `/tasks/schedules/${scheduleId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
  },

  deleteScheduleInstance(scheduleId: string): Promise<void> {
    return request<void>(`/tasks/schedules/${scheduleId}`, {
      method: 'DELETE',
    });
  },

  updateStatus(id: string, status: TaskStatus): Promise<Task> {
    return request<Task>(`/tasks/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  remove(id: string): Promise<void> {
    return request<void>(`/tasks/${id}`, {
      method: 'DELETE',
    });
  },
};
