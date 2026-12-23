import { useCallback, useEffect, useMemo, useState } from 'react';
import { tasksApi } from '../api/tasksApi';
import {
  CreateScheduleInstancePayload,
  CreateTaskPayload,
  Task,
  TaskScheduleInstance,
  UpdateScheduleInstancePayload,
  UpdateTaskPayload,
} from '../types/task';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error';
  text: string;
}

export function useTasks(userId: string | null) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(userId));
  const [isMutating, setIsMutating] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const fetchTasks = useCallback(async () => {
    if (!userId) {
      setTasks([]);
      setLoadError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await tasksApi.list();
      setTasks(data);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Error al cargar las tareas desde el servidor.';
      setLoadError(message);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void fetchTasks();
  }, [fetchTasks]);

  const allSchedules = useMemo<TaskScheduleInstance[]>(() => {
    const list: TaskScheduleInstance[] = [];
    for (const task of tasks) {
      for (const s of task.schedules) {
        list.push({
          ...s,
          title: task.title,
          description: task.description,
          taskType: task.taskType,
          color: task.color,
        });
      }
    }
    return list;
  }, [tasks]);

  const createTask = useCallback(
    async (payload: CreateTaskPayload): Promise<Task> => {
      setIsMutating(true);
      try {
        const created = await tasksApi.create(payload);
        setTasks((prev) => [created, ...prev]);
        pushToast(
          'success',
          created.taskType === 'reusable'
            ? 'Tarea reutilizable creada.'
            : 'Tarea creada correctamente.'
        );
        return created;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'No se pudo crear la tarea.';
        pushToast('error', msg);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [pushToast]
  );

  const updateTask = useCallback(
    async (id: string, payload: UpdateTaskPayload): Promise<Task> => {
      setIsMutating(true);
      try {
        const updated = await tasksApi.update(id, payload);
        setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
        pushToast('success', 'Tarea actualizada.');
        return updated;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'No se pudo actualizar la tarea.';
        pushToast('error', msg);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [pushToast]
  );

  const createScheduleInstance = useCallback(
    async (
      taskId: string,
      payload: CreateScheduleInstancePayload,
      confirmationText?: string
    ): Promise<TaskScheduleInstance> => {
      setIsMutating(true);
      try {
        const instance = await tasksApi.createScheduleInstance(taskId, payload);
        setTasks((prev) =>
          prev.map((t) => {
            if (t.id !== taskId) return t;
            if (t.taskType === 'single') {
              return {
                ...t,
                scheduledDate: instance.scheduledDate,
                startTime: instance.startTime,
                endTime: instance.endTime,
                status: instance.status,
                schedules: [instance],
              };
            }
            return {
              ...t,
              schedules: [...t.schedules, instance],
            };
          })
        );
        pushToast(
          'success',
          confirmationText ||
            `Programada: ${instance.startTime}–${instance.endTime}`
        );
        return instance;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'No se pudo programar la tarea.';
        pushToast('error', msg);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [pushToast]
  );

  const updateScheduleInstance = useCallback(
    async (
      scheduleId: string,
      payload: UpdateScheduleInstancePayload,
      confirmationText?: string
    ): Promise<TaskScheduleInstance> => {
      let previousSnapshot: Task[] = [];
      setTasks((prev) => {
        previousSnapshot = prev;
        return prev.map((t) => {
          const idx = t.schedules.findIndex((s) => s.id === scheduleId);
          if (idx === -1) return t;
          const updatedSchedules = t.schedules.map((s) =>
            s.id === scheduleId ? { ...s, ...payload } : s
          );
          const first = t.taskType === 'single' ? updatedSchedules[0] : null;
          return {
            ...t,
            scheduledDate: first ? first.scheduledDate : t.scheduledDate,
            startTime: first ? first.startTime : t.startTime,
            endTime: first ? first.endTime : t.endTime,
            status: first ? first.status : t.status,
            schedules: updatedSchedules,
          };
        });
      });

      setIsMutating(true);
      try {
        const saved = await tasksApi.updateScheduleInstance(scheduleId, payload);
        setTasks((prev) =>
          prev.map((t) => {
            if (t.id !== saved.taskId) return t;
            const updatedSchedules = t.schedules.map((s) =>
              s.id === scheduleId ? saved : s
            );
            const first = t.taskType === 'single' ? updatedSchedules[0] : null;
            return {
              ...t,
              scheduledDate: first ? first.scheduledDate : t.scheduledDate,
              startTime: first ? first.startTime : t.startTime,
              endTime: first ? first.endTime : t.endTime,
              status: first ? first.status : t.status,
              schedules: updatedSchedules,
            };
          })
        );
        pushToast(
          'success',
          confirmationText || `Horario actualizado: ${saved.startTime}–${saved.endTime}`
        );
        return saved;
      } catch (err) {
        setTasks(previousSnapshot);
        const msg =
          err instanceof Error
            ? err.message
            : 'No se pudo actualizar la programación.';
        pushToast('error', msg);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [pushToast]
  );

  const toggleScheduleStatus = useCallback(
    async (schedule: TaskScheduleInstance): Promise<void> => {
      const nextStatus = schedule.status === 'completed' ? 'pending' : 'completed';
      await updateScheduleInstance(
        schedule.id,
        { status: nextStatus },
        nextStatus === 'completed'
          ? 'Programación marcada como completada.'
          : 'Programación marcada como pendiente.'
      );
    },
    [updateScheduleInstance]
  );

  const deleteScheduleInstance = useCallback(
    async (schedule: TaskScheduleInstance, message?: string): Promise<void> => {
      let previousSnapshot: Task[] = [];
      setTasks((prev) => {
        previousSnapshot = prev;
        return prev.map((t) => {
          if (t.id !== schedule.taskId) return t;
          const remaining = t.schedules.filter((s) => s.id !== schedule.id);
          return {
            ...t,
            scheduledDate: t.taskType === 'single' ? null : t.scheduledDate,
            startTime: t.taskType === 'single' ? null : t.startTime,
            endTime: t.taskType === 'single' ? null : t.endTime,
            schedules: remaining,
          };
        });
      });

      setIsMutating(true);
      try {
        await tasksApi.deleteScheduleInstance(schedule.id);
        pushToast(
          'success',
          message ||
            (schedule.taskType === 'reusable'
              ? 'Programación eliminada. La tarea reutilizable sigue disponible.'
              : 'Tarea devuelta a pendientes.')
        );
      } catch (err) {
        setTasks(previousSnapshot);
        const msg =
          err instanceof Error
            ? err.message
            : 'No se pudo eliminar la programación.';
        pushToast('error', msg);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [pushToast]
  );

  const toggleTaskStatus = useCallback(
    async (task: Task): Promise<void> => {
      const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
      let previousSnapshot: Task[] = [];
      setTasks((prev) => {
        previousSnapshot = prev;
        return prev.map((t) =>
          t.id === task.id
            ? {
                ...t,
                status: nextStatus,
                schedules:
                  t.taskType === 'single'
                    ? t.schedules.map((s) => ({ ...s, status: nextStatus }))
                    : t.schedules,
              }
            : t
        );
      });

      setIsMutating(true);
      try {
        const saved = await tasksApi.updateStatus(task.id, nextStatus);
        setTasks((prev) => prev.map((t) => (t.id === task.id ? saved : t)));
        pushToast(
          'success',
          nextStatus === 'completed'
            ? 'Tarea marcada como completada.'
            : 'Tarea marcada como pendiente.'
        );
      } catch (err) {
        setTasks(previousSnapshot);
        const msg =
          err instanceof Error
            ? err.message
            : 'No se pudo actualizar el estado.';
        pushToast('error', msg);
      } finally {
        setIsMutating(false);
      }
    },
    [pushToast]
  );

  const deleteTask = useCallback(
    async (id: string): Promise<void> => {
      setIsMutating(true);
      try {
        await tasksApi.remove(id);
        setTasks((prev) => prev.filter((t) => t.id !== id));
        pushToast('success', 'Tarea eliminada.');
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'No se pudo eliminar la tarea.';
        pushToast('error', msg);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [pushToast]
  );

  return {
    tasks,
    allSchedules,
    isLoading,
    isMutating,
    loadError,
    toasts,
    pushToast,
    dismissToast,
    refreshTasks: fetchTasks,
    createTask,
    updateTask,
    createScheduleInstance,
    updateScheduleInstance,
    toggleScheduleStatus,
    deleteScheduleInstance,
    toggleTaskStatus,
    deleteTask,
  };
}
