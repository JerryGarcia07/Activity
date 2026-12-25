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
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                  activeTab === tab.id
                    ? 'bg-solar text-white shadow-warmBtn'
                    : 'bg-white border border-sand text-taupe hover:bg-peachTint/60 hover:text-espresso shadow-softPanel'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    activeTab === tab.id
                      ? 'bg-white/25 text-white'
                      : 'bg-creamTrack text-taupe'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar tareas..."
              className="w-full rounded-xl border border-sand bg-white pl-9 pr-3 py-2 text-xs text-espresso placeholder:text-muted shadow-softPanel focus:border-solar focus:ring-4 focus:ring-solar/15 focus:outline-none"
            />
          </div>
        </div>

        {/* Vista de programaciones individuales (instancias del calendario) */}
        {isScheduleView ? (
          filteredSchedules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-sand bg-white p-10 text-center shadow-softPanel">
              <Calendar className="mx-auto h-7 w-7 text-muted/60 mb-2" />
              <p className="text-sm font-bold text-espresso">
                No hay programaciones en esta vista
              </p>
              <p className="mt-1 text-xs text-muted">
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
                    className="group flex items-start justify-between gap-3 rounded-2xl border border-sand bg-white p-4 shadow-softPanel hover:shadow-card hover:border-solar/30 transition-all"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onToggleScheduleStatus(schedule)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all ${
                          isCompleted
                            ? 'border-emeraldDone bg-emeraldDone text-white'
                            : 'border-sand bg-softCream hover:border-solar'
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
                            className={`text-sm font-bold break-words ${
                              isCompleted
                                ? 'line-through text-muted'
                                : 'text-espresso'
                            }`}
                          >
                            {schedule.title}
                          </h3>
                          {schedule.taskType === 'reusable' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-pinkTint border border-pinkPop/30 px-2 py-0.5 text-[10px] font-bold text-reusablePink">
                              <Repeat2 className="h-3 w-3" />
                              Reutilizable
                            </span>
                          )}
                        </div>

                        {schedule.description && (
                          <p className="mt-1 text-xs text-cocoa break-words">
                            {schedule.description}
                          </p>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-creamTrack px-2 py-1 font-semibold text-taupe">
                            <Calendar className="h-3 w-3 text-solar" />
                            {formatShortDate(schedule.scheduledDate)}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-lg bg-creamTrack px-2 py-1 font-semibold text-taupe tabular-nums">
                            <Clock className="h-3 w-3 text-solar" />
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
                          className="rounded-xl p-2 text-muted hover:bg-peachTint hover:text-espresso"
                          title="Editar programación"
                          aria-label={`Editar programación de ${schedule.title}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteSchedule(schedule)}
                        className="rounded-xl p-2 text-muted hover:bg-rose-50 hover:text-rose-600"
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
          <div className="rounded-2xl border border-dashed border-sand bg-white p-10 text-center shadow-softPanel">
            <p className="text-sm font-bold text-espresso">
              No hay tareas en esta vista
            </p>
            <p className="mt-1 text-xs text-muted">
              Crea una nueva tarea única o reutilizable para organizar tu semana.
            </p>
            <button
              type="button"
              onClick={onOpenNewTask}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-solar px-5 py-2 text-xs font-bold text-white shadow-warmBtn hover:bg-solarDark"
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
                  className="group rounded-2xl border border-sand bg-white p-4 shadow-softPanel hover:shadow-card hover:border-solar/30 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {!isReusable ? (
                        <button
                          type="button"
                          onClick={() => onToggleTaskStatus(task)}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all ${
                            isSingleCompleted
                              ? 'border-emeraldDone bg-emeraldDone text-white'
                              : 'border-sand bg-softCream hover:border-solar'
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
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-pinkTint text-reusablePink ring-1 ring-pinkPop/30">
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
                            className={`text-sm font-bold break-words ${
                              isSingleCompleted
                                ? 'line-through text-muted'
                                : 'text-espresso'
                            }`}
                          >
                            {task.title}
                          </h3>
                          {isReusable ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-pinkTint border border-pinkPop/30 px-2 py-0.5 text-[10px] font-bold text-reusablePink">
                              Reutilizable · {task.schedules.length}
                            </span>
                          ) : task.schedules.length === 0 &&
                            !isSingleCompleted ? (
                            <span className="inline-flex items-center rounded-full bg-peachTint border border-apricot/60 px-2 py-0.5 text-[10px] font-bold text-espresso">
                              Sin horario
                            </span>
                          ) : null}
                        </div>

                        {task.description && (
                          <p className="mt-1 text-xs text-cocoa leading-relaxed break-words">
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
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold tabular-nums transition-all ${
                                  s.status === 'completed'
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700 line-through'
                                    : 'bg-creamTrack border-sand text-taupe hover:bg-peachTint hover:border-solar/30 hover:text-espresso'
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
                                  <Check className="h-3 w-3 text-emeraldDone" />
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
                        className="rounded-xl p-2 text-solar bg-peachTint/70 hover:bg-peachTint"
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
                        className="rounded-xl p-2 text-muted hover:bg-peachTint hover:text-espresso"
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
                        className="rounded-xl p-2 text-muted hover:bg-rose-50 hover:text-rose-600"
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
