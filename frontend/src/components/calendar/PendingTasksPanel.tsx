import { useState } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  CalendarPlus,
  Check,
  GripVertical,
  Inbox,
  Pencil,
  Repeat2,
  Trash2,
  X,
} from 'lucide-react';
import { Task, TaskType } from '../../types/task';
import { getSolidTaskColor } from '../../utils/taskColors';

interface DraggablePoolCardProps {
  task: Task;
  onToggleStatus: (task: Task) => void;
  onQuickSchedule: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
}

function DraggablePoolCard({
  task,
  onToggleStatus,
  onQuickSchedule,
  onEditTask,
  onDeleteTask,
}: DraggablePoolCardProps) {
  const isReusable = task.taskType === 'reusable';
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `pool-task:${task.id}`,
      data: {
        task,
        source: isReusable ? 'reusable' : 'pending',
      },
    });

  const isCompleted = !isReusable && task.status === 'completed';
  const solid = getSolidTaskColor(task.color, task.id, isCompleted);

  const style = {
    backgroundColor: solid.backgroundColor,
    borderColor: solid.borderColor,
    color: solid.textColor,
    ...(transform ? { transform: CSS.Translate.toString(transform) } : {}),
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      data-testid={`pending-task-${task.id}`}
      data-color={solid.backgroundColor}
      className={`relative overflow-hidden group flex items-start gap-2 rounded-xl border pl-3 pr-2.5 py-2.5 shadow-sm transition-shadow cursor-grab active:cursor-grabbing select-none ${
        isDragging ? 'opacity-35 shadow-none' : 'hover:shadow-md'
      }`}
    >
      {/* Barra lateral sólida izquierda integrada al color */}
      <span
        aria-hidden="true"
        style={{ backgroundColor: solid.accentColor }}
        className="absolute inset-y-0 left-0 w-1"
      />

      <div className="mt-0.5 text-white shrink-0">
        <GripVertical className="h-4 w-4" />
      </div>

      {isReusable ? (
        <span
          style={{
            backgroundColor: solid.accentColor,
            borderColor: solid.borderColor,
          }}
          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border text-white"
          title="Tarea reutilizable: permanece disponible al programarla"
        >
          <Repeat2 className="h-3 w-3" />
        </span>
      ) : (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onToggleStatus(task)}
          style={{
            backgroundColor: isCompleted ? '#10B981' : '#FFFFFF',
            borderColor: isCompleted ? '#047857' : solid.borderColor,
          }}
          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition-transform hover:scale-105"
          aria-label={
            isCompleted ? 'Marcar como pendiente' : 'Marcar como completada'
          }
        >
          {isCompleted && <Check className="h-3 w-3 text-white stroke-[3]" />}
        </button>
      )}

      <div className="min-w-0 flex-1 text-white">
        <div className="flex items-center gap-1.5 min-w-0">
          <p
            className={`text-xs font-semibold truncate text-white ${
              isCompleted ? 'line-through' : ''
            }`}
          >
            {task.title}
          </p>
          {isCompleted && (
            <span className="ml-auto rounded bg-emerald-600 px-1.5 py-px text-[9px] font-bold uppercase tracking-wide text-white shrink-0">
              Hecho
            </span>
          )}
          {isReusable && task.schedules.length > 0 && (
            <span
              style={{ backgroundColor: solid.accentColor }}
              className="ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white shrink-0 tabular-nums"
            >
              ×{task.schedules.length}
            </span>
          )}
        </div>
        {task.description && (
          <p
            style={{ color: solid.metaTextColor }}
            className="mt-0.5 text-[11px] line-clamp-1"
          >
            {task.description}
          </p>
        )}

        {/* Botones sólidos de alto contraste */}
        <div
          className="mt-2 flex items-center gap-1"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onQuickSchedule(task)}
            className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2 py-0.5 text-[10.5px] font-semibold text-slate-800 hover:bg-slate-50 shadow-sm"
            title="Programar manualmente"
            aria-label={`Programar ${task.title}`}
          >
            <CalendarPlus className="h-3 w-3 text-indigo-600" />
            Programar
          </button>

          <button
            type="button"
            onClick={() => onEditTask(task)}
            className="rounded-lg bg-white border border-slate-200 p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-sm"
            title={isReusable ? 'Editar tarea original' : 'Editar tarea'}
            aria-label={`Editar ${task.title}`}
          >
            <Pencil className="h-3 w-3" />
          </button>

          <button
            type="button"
            onClick={() => onDeleteTask(task)}
            className="rounded-lg bg-white border border-slate-200 p-1 text-slate-600 hover:text-rose-600 hover:bg-rose-50 shadow-sm"
            title="Eliminar tarea"
            aria-label={`Eliminar ${task.title}`}
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface PendingTasksPanelProps {
  tasks: Task[];
  draggedCalendarTaskType: TaskType | null;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onToggleStatus: (task: Task) => void;
  onQuickSchedule: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
}

type PoolFilter = 'all' | 'single' | 'reusable';

export function PendingTasksPanel({
  tasks,
  draggedCalendarTaskType,
  isMobileOpen,
  onCloseMobile,
  onToggleStatus,
  onQuickSchedule,
  onEditTask,
  onDeleteTask,
}: PendingTasksPanelProps) {
  const [poolFilter, setPoolFilter] = useState<PoolFilter>('all');

  const { setNodeRef, isOver } = useDroppable({
    id: 'pending-pool',
    data: {
      type: 'pending-pool',
    },
  });

  const reusableTasks = tasks.filter((t) => t.taskType === 'reusable');
  const unscheduledPending = tasks.filter(
    (t) =>
      t.taskType === 'single' &&
      t.schedules.length === 0 &&
      t.status === 'pending'
  );

  const showReusable = poolFilter === 'all' || poolFilter === 'reusable';
  const showSingle = poolFilter === 'all' || poolFilter === 'single';
  const visibleCount =
    poolFilter === 'all'
      ? reusableTasks.length + unscheduledPending.length
      : poolFilter === 'reusable'
        ? reusableTasks.length
        : unscheduledPending.length;

  const isDraggingFromCalendar = draggedCalendarTaskType !== null;

  const panelBody = (
    <div
      ref={setNodeRef}
      data-testid="pending-tasks-panel"
      aria-label="Tareas disponibles para programar"
      className={`flex h-full flex-col bg-white lg:border-l border-slate-200/80 transition-colors ${
        isOver && isDraggingFromCalendar
          ? 'bg-amber-50/70 ring-2 ring-inset ring-amber-400/70'
          : ''
      }`}
    >
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Tareas disponibles
          </h2>
          <span
            data-testid="pool-count-badge"
            className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 tabular-nums"
          >
            {visibleCount}
          </span>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Cerrar panel de tareas"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Filtros de visualización de la lista */}
      <div className="px-3.5 pt-3 pb-1 shrink-0">
        <div
          className="flex items-center gap-1 rounded-xl bg-slate-100/90 p-1"
          role="tablist"
          aria-label="Filtrar tareas disponibles"
        >
          {(
            [
              { id: 'all', label: 'Todas' },
              { id: 'single', label: 'Únicas' },
              { id: 'reusable', label: 'Reutilizables' },
            ] as const
          ).map((tab) => {
            const isActive = poolFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`pool-filter-${tab.id}`}
                onClick={() => setPoolFilter(tab.id)}
                className={`rounded-lg py-1.5 px-2 text-[10.5px] font-semibold transition-all whitespace-nowrap ${
                  tab.id === 'reusable' ? 'flex-[1.35]' : 'flex-1'
                } ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {isDraggingFromCalendar && (
        <div className="mx-3.5 mt-2 rounded-xl border border-dashed border-amber-300 bg-amber-50/90 px-3 py-2 text-center text-[11px] font-semibold text-amber-800 shrink-0">
          {draggedCalendarTaskType === 'reusable'
            ? 'Suelta aquí para eliminar solo esta programación'
            : 'Suelta aquí para devolver a pendientes'}
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-5">
        {/* Sección: Tareas Reutilizables */}
        {showReusable && (
          <div className="space-y-2" data-testid="pool-section-reusable">
            <div className="flex items-center justify-between px-0.5">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-indigo-600">
                <Repeat2 className="h-3.5 w-3.5" />
                Reutilizables
              </span>
              <span className="text-[10.5px] font-semibold text-slate-400 tabular-nums">
                {reusableTasks.length}
              </span>
            </div>

            {reusableTasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-indigo-200/80 bg-indigo-50/30 px-3 py-4 text-center">
                <p className="text-[11px] font-medium text-slate-600">
                  No hay tareas reutilizables
                </p>
                <p className="text-[10.5px] text-slate-400 mt-0.5 leading-snug">
                  Crea tareas como <span className="font-semibold">Trabajar</span>{' '}
                  o <span className="font-semibold">Ejercicio</span> para
                  programarlas varios días.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {reusableTasks.map((task) => (
                  <DraggablePoolCard
                    key={task.id}
                    task={task}
                    onToggleStatus={onToggleStatus}
                    onQuickSchedule={(t) => {
                      onCloseMobile();
                      onQuickSchedule(t);
                    }}
                    onEditTask={(t) => {
                      onCloseMobile();
                      onEditTask(t);
                    }}
                    onDeleteTask={(t) => {
                      onCloseMobile();
                      onDeleteTask(t);
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Sección: Tareas Únicas Pendientes */}
        {showSingle && (
          <div className="space-y-2" data-testid="pool-section-single">
            <div className="flex items-center justify-between px-0.5">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                Pendientes únicas
              </span>
              <span className="text-[10.5px] font-semibold text-slate-400 tabular-nums">
                {unscheduledPending.length}
              </span>
            </div>

            {unscheduledPending.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-5 text-center">
                <Inbox className="h-5 w-5 text-slate-300 mb-1" />
                <p className="text-xs font-medium text-slate-500">
                  No hay tareas únicas pendientes
                </p>
                <p className="text-[10.5px] text-slate-400 mt-0.5">
                  Todas están programadas o completadas.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {unscheduledPending.map((task) => (
                  <DraggablePoolCard
                    key={task.id}
                    task={task}
                    onToggleStatus={onToggleStatus}
                    onQuickSchedule={(t) => {
                      onCloseMobile();
                      onQuickSchedule(t);
                    }}
                    onEditTask={(t) => {
                      onCloseMobile();
                      onEditTask(t);
                    }}
                    onDeleteTask={(t) => {
                      onCloseMobile();
                      onDeleteTask(t);
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="px-3.5 py-2.5 border-t border-slate-100 bg-slate-50/60 shrink-0">
        <p className="text-[10.5px] text-slate-500 text-center leading-snug">
          <span className="hidden lg:inline">
            Arrastra al calendario o usa{' '}
            <span className="font-semibold text-indigo-600">Programar</span>.
          </span>
          <span className="lg:hidden">
            Pulsa{' '}
            <span className="font-semibold text-indigo-600">Programar</span>{' '}
            para asignar día y hora.
          </span>
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Panel lateral fijo en escritorio/laptop */}
      <section
        data-tour="available-tasks"
        className="hidden lg:block lg:w-64 xl:w-[17.5rem] shrink-0 h-full overflow-hidden"
      >
        {panelBody}
      </section>

      {/* Cajón deslizante en móvil/tablet para no comprimir el calendario */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden animate-fade-in">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <section className="relative z-10 w-[86vw] max-w-sm h-full shadow-2xl">
            {panelBody}
          </section>
        </div>
      )}
    </>
  );
}
