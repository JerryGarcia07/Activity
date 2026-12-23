import { useMemo, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  Pencil,
  Plus,
  Repeat2,
  Search,
  Trash2,
} from 'lucide-react';
import { Task, TaskScheduleInstance } from '../../types/task';
import { formatDurationLabel, formatShortDate } from '../../utils/calendar';
import { getSolidTaskColor } from '../../utils/taskColors';

type FilterTab = 'all' | 'pending' | 'reusable' | 'scheduled' | 'completed';

interface TaskListViewProps {
  tasks: Task[];
  allSchedules: TaskScheduleInstance[];
  onToggleTaskStatus: (task: Task) => void;
  onToggleScheduleStatus: (schedule: TaskScheduleInstance) => void;
  onEditTask: (task: Task) => void;
  onEditSchedule: (schedule: TaskScheduleInstance, parentTask: Task) => void;
  onScheduleTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onDeleteSchedule: (schedule: TaskScheduleInstance) => void;
  onOpenNewTask: () => void;
}

export function TaskListView({
  tasks,
  allSchedules,
  onToggleTaskStatus,
  onToggleScheduleStatus,
  onEditTask,
  onEditSchedule,
  onScheduleTask,
  onDeleteTask,
  onDeleteSchedule,
  onOpenNewTask,
}: TaskListViewProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');

  const counts = useMemo(() => {
    return {
      all: tasks.length,
      pending: tasks.filter(
        (t) =>
          t.taskType === 'single' &&
          t.status === 'pending' &&
          t.schedules.length === 0
      ).length,
      reusable: tasks.filter((t) => t.taskType === 'reusable').length,
      scheduled: allSchedules.length,
      completed:
        allSchedules.filter((s) => s.status === 'completed').length +
        tasks.filter(
          (t) =>
            t.taskType === 'single' &&
            t.schedules.length === 0 &&
            t.status === 'completed'
        ).length,
    };
  }, [tasks, allSchedules]);

  const query = search.trim().toLowerCase();

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (
        activeTab === 'pending' &&
        !(
          task.taskType === 'single' &&
          task.status === 'pending' &&
          task.schedules.length === 0
        )
      ) {
        return false;
      }
      if (activeTab === 'reusable' && task.taskType !== 'reusable') {
        return false;
      }
      if (activeTab === 'completed') {
        const hasCompletedSchedule = task.schedules.some(
          (s) => s.status === 'completed'
        );
        const isCompletedSingle =
          task.taskType === 'single' && task.status === 'completed';
        if (!hasCompletedSchedule && !isCompletedSingle) return false;
      }
      if (!query) return true;
      return (
        task.title.toLowerCase().includes(query) ||
        (task.description ?? '').toLowerCase().includes(query)
      );
    });
  }, [tasks, activeTab, query]);

  const filteredSchedules = useMemo(() => {
    return allSchedules
      .filter((s) => {
        if (activeTab === 'completed' && s.status !== 'completed') return false;
        if (!query) return true;
        return (
          s.title.toLowerCase().includes(query) ||
          (s.description ?? '').toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        if (a.scheduledDate !== b.scheduledDate) {
          return a.scheduledDate.localeCompare(b.scheduledDate);
        }
        return a.startTime.localeCompare(b.startTime);
      });
  }, [allSchedules, activeTab, query]);

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'Todas', count: counts.all },
    { id: 'pending', label: 'Únicas pendientes', count: counts.pending },
    { id: 'reusable', label: 'Reutilizables', count: counts.reusable },
    { id: 'scheduled', label: 'Programadas', count: counts.scheduled },
    { id: 'completed', label: 'Completadas', count: counts.completed },
  ];

  const isScheduleView = activeTab === 'scheduled';

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                    : 'bg-white border border-slate-200/90 text-slate-600 hover:bg-slate-50 shadow-soft'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    activeTab === tab.id
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar tareas..."
              className="w-full rounded-xl border border-slate-200/90 bg-white pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 shadow-soft focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
            />
          </div>
        </div>

        {/* Vista de programaciones individuales (instancias del calendario) */}
        {isScheduleView ? (
          filteredSchedules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center shadow-soft">
              <Calendar className="mx-auto h-7 w-7 text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-700">
                No hay programaciones en esta vista
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Arrastra una tarea al calendario o pulsa el botón Programar.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredSchedules.map((schedule) => {
                const isCompleted = schedule.status === 'completed';
                const solid = getSolidTaskColor(
                  schedule.color,
                  schedule.taskId,
                  isCompleted
                );
                const parentTask = tasks.find((t) => t.id === schedule.taskId);

                return (
                  <div
                    key={schedule.id}
                    className="group flex items-start justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft hover:shadow-card hover:border-slate-300/80 transition-all"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onToggleScheduleStatus(schedule)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all ${
                          isCompleted
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-slate-300 bg-white hover:border-indigo-400'
                        }`}
                        aria-label={
                          isCompleted
                            ? 'Marcar programación como pendiente'
                            : 'Marcar programación como completada'
                        }
                      >
                        {isCompleted && <Check className="h-3.5 w-3.5" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            style={{ backgroundColor: solid.dotColor }}
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                          />
                          <h3
                            className={`text-sm font-semibold break-words ${
                              isCompleted
                                ? 'line-through text-slate-400'
                                : 'text-slate-900'
                            }`}
                          >
                            {schedule.title}
                          </h3>
                          {schedule.taskType === 'reusable' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                              <Repeat2 className="h-3 w-3" />
                              Reutilizable
                            </span>
                          )}
                        </div>

                        {schedule.description && (
                          <p className="mt-1 text-xs text-slate-500 break-words">
                            {schedule.description}
                          </p>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 font-medium text-slate-700">
                            <Calendar className="h-3 w-3 text-slate-500" />
                            {formatShortDate(schedule.scheduledDate)}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 font-medium text-slate-700 tabular-nums">
                            <Clock className="h-3 w-3 text-slate-500" />
                            {schedule.startTime}–{schedule.endTime} (
                            {formatDurationLabel(
                              schedule.startTime,
                              schedule.endTime
                            )}
                            )
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {parentTask && (
                        <button
                          type="button"
                          onClick={() => onEditSchedule(schedule, parentTask)}
                          className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          title="Editar programación"
                          aria-label={`Editar programación de ${schedule.title}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteSchedule(schedule)}
                        className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Eliminar programación"
                        aria-label={`Eliminar programación de ${schedule.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : filteredTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center shadow-soft">
            <p className="text-sm font-semibold text-slate-700">
              No hay tareas en esta vista
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Crea una nueva tarea única o reutilizable para organizar tu semana.
            </p>
            <button
              type="button"
              onClick={onOpenNewTask}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Crear tarea
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTasks.map((task) => {
              const isReusable = task.taskType === 'reusable';
              const isSingleCompleted =
                !isReusable && task.status === 'completed';
              const solid = getSolidTaskColor(
                task.color,
                task.id,
                isSingleCompleted
              );
              const visibleSchedules =
                activeTab === 'completed'
                  ? task.schedules.filter((s) => s.status === 'completed')
                  : task.schedules;

              return (
                <div
                  key={task.id}
                  className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft hover:shadow-card hover:border-slate-300/80 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {!isReusable ? (
                        <button
                          type="button"
                          onClick={() => onToggleTaskStatus(task)}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all ${
                            isSingleCompleted
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : 'border-slate-300 bg-white hover:border-indigo-400'
                          }`}
                          aria-label={
                            isSingleCompleted
                              ? 'Marcar como pendiente'
                              : 'Marcar como completada'
                          }
                        >
                          {isSingleCompleted && (
                            <Check className="h-3.5 w-3.5" />
                          )}
                        </button>
                      ) : (
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70">
                          <Repeat2 className="h-3.5 w-3.5" />
                        </span>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            style={{ backgroundColor: solid.dotColor }}
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                          />
                          <h3
                            className={`text-sm font-semibold break-words ${
                              isSingleCompleted
                                ? 'line-through text-slate-400'
                                : 'text-slate-900'
                            }`}
                          >
                            {task.title}
                          </h3>
                          {isReusable ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                              Reutilizable · {task.schedules.length}
                            </span>
                          ) : task.schedules.length === 0 &&
                            !isSingleCompleted ? (
                            <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200/70 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                              Sin horario
                            </span>
                          ) : null}
                        </div>

                        {task.description && (
                          <p className="mt-1 text-xs text-slate-500 leading-relaxed break-words">
                            {task.description}
                          </p>
                        )}

                        {visibleSchedules.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {visibleSchedules.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => onEditSchedule(s, task)}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium tabular-nums transition-all ${
                                  s.status === 'completed'
                                    ? 'bg-emerald-50/70 border-emerald-200/80 text-emerald-700 line-through'
                                    : 'bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-800'
                                }`}
                                title="Clic para editar esta programación"
                              >
                                <Calendar className="h-3 w-3 shrink-0" />
                                <span>{formatShortDate(s.scheduledDate)}</span>
                                <span className="opacity-60">·</span>
                                <span>
                                  {s.startTime}–{s.endTime}
                                </span>
                                {s.status === 'completed' && (
                                  <Check className="h-3 w-3 text-emerald-600" />
                                )}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onScheduleTask(task)}
                        className="rounded-xl p-2 text-indigo-600 bg-indigo-50/70 hover:bg-indigo-100"
                        title={
                          isReusable
                            ? 'Agregar nueva programación'
                            : 'Programar en el calendario'
                        }
                        aria-label={`Programar ${task.title}`}
                      >
                        <CalendarPlus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        title={
                          isReusable
                            ? 'Editar tarea original'
                            : 'Editar tarea'
                        }
                        aria-label={`Editar ${task.title}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task)}
                        className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Eliminar tarea"
                        aria-label={`Eliminar ${task.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
