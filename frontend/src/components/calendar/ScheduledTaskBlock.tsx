import { PointerEvent as ReactPointerEvent, useRef, useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Check, Pencil, Repeat2, Trash2 } from 'lucide-react';
import { TaskScheduleInstance } from '../../types/task';
import {
  clampResizedEndMinutes,
  formatDurationLabel,
  minutesToTime,
  PositionedSchedule,
  SLOT_HEIGHT_PX,
  SLOT_MINUTES,
} from '../../utils/calendar';
import { getTaskColorScheme } from '../../utils/taskColors';

interface ScheduledTaskBlockProps {
  positioned: PositionedSchedule;
  isPastDay?: boolean;
  onToggleStatus: (schedule: TaskScheduleInstance) => void;
  onEditSchedule: (schedule: TaskScheduleInstance) => void;
  onDeleteSchedule: (schedule: TaskScheduleInstance) => void;
  onResizeEnd: (schedule: TaskScheduleInstance, newEndTime: string) => void;
}

export function ScheduledTaskBlock({
  positioned,
  isPastDay = false,
  onToggleStatus,
  onEditSchedule,
  onDeleteSchedule,
  onResizeEnd,
}: ScheduledTaskBlockProps) {
  const { schedule, startMinutes, endMinutes, column, totalColumns } =
    positioned;
  const [liveEndMinutes, setLiveEndMinutes] = useState<number | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `calendar-schedule:${schedule.id}`,
    data: {
      schedule,
      source: 'calendar',
    },
    disabled: liveEndMinutes !== null || isPastDay,
  });

  const effectiveEndMinutes = liveEndMinutes ?? endMinutes;
  const effectiveEndTime = minutesToTime(effectiveEndMinutes);
  const startTime = schedule.startTime;

  const topPx = (startMinutes / SLOT_MINUTES) * SLOT_HEIGHT_PX;
  const heightPx = Math.max(
    SLOT_HEIGHT_PX,
    ((effectiveEndMinutes - startMinutes) / SLOT_MINUTES) * SLOT_HEIGHT_PX
  );
  const slotsTall = Math.round(
    (effectiveEndMinutes - startMinutes) / SLOT_MINUTES
  );

  const widthPercent = 100 / totalColumns;
  const leftPercent = column * widthPercent;

  const isCompleted = schedule.status === 'completed';
  const isReusable = schedule.taskType === 'reusable';
  const colors = getTaskColorScheme(schedule.taskId, isCompleted);

  const handleResizePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();

    const initialClientY = e.clientY;
    const initialEnd = endMinutes;
    let latestEnd = initialEnd;
    setLiveEndMinutes(initialEnd);

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const deltaY = moveEvent.clientY - initialClientY;
      const deltaMinutes = (deltaY / SLOT_HEIGHT_PX) * SLOT_MINUTES;
      latestEnd = clampResizedEndMinutes(
        startMinutes,
        initialEnd + deltaMinutes
      );
      setLiveEndMinutes(latestEnd);
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      setLiveEndMinutes(null);

      if (latestEnd !== initialEnd) {
        onResizeEnd(schedule, minutesToTime(latestEnd));
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  return (
    <div
      ref={setNodeRef}
      data-schedule-block-id={schedule.id}
      data-testid={`scheduled-task-${schedule.id}`}
      style={{
        top: `${topPx + 2}px`,
        height: `${Math.max(24, heightPx - 4)}px`,
        left: `calc(${leftPercent}% + 3px)`,
        width: `calc(${widthPercent}% - 6px)`,
      }}
      {...listeners}
      {...attributes}
      onPointerDown={(e) => {
        pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
        listeners?.onPointerDown?.(e);
      }}
      onClick={(e) => {
        if (liveEndMinutes !== null) return;
        const startPos = pointerDownPosRef.current;
        if (startPos) {
          const moved = Math.hypot(
            e.clientX - startPos.x,
            e.clientY - startPos.y
          );
          if (moved >= 5) return;
        }
        onEditSchedule(schedule);
      }}
      className={`group absolute z-10 flex flex-col justify-start overflow-hidden rounded-xl border pl-2 pr-1.5 py-1 shadow-soft select-none transition-all duration-150 ${
        isPastDay ? 'bg-white/95 border-slate-300/90' : `${colors.bg} ${colors.border} ${colors.ring}`
      } ${
        isDragging
          ? 'opacity-25 shadow-none scale-[0.98]'
          : isPastDay
            ? 'saturate-[0.4] opacity-90 cursor-not-allowed hover:opacity-100'
            : 'cursor-grab active:cursor-grabbing hover:shadow-card hover:ring-2 hover:z-20'
      } ${liveEndMinutes !== null ? 'z-30 ring-2 ring-indigo-400/70 shadow-card' : ''}`}
      title={
        isPastDay
          ? 'Día cerrado — puedes revisar o marcar el estado de esta tarea, pero no agregar ni mover tareas en fechas pasadas.'
          : undefined
      }
    >
      {/* Barra vertical de acento moderna */}
      <span
        aria-hidden="true"
        className={`absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full ${colors.accentBar}`}
      />

      <div className="flex items-start gap-1 min-w-0">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(schedule);
          }}
          className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border transition-all ${
            isCompleted
              ? 'border-emerald-500 bg-emerald-500 text-white'
              : 'border-slate-400/70 bg-white/90 hover:border-indigo-500'
          }`}
          aria-label={
            isCompleted
              ? 'Marcar programación como pendiente'
              : 'Marcar programación como completada'
          }
        >
          {isCompleted && <Check className="h-2.5 w-2.5 stroke-[3]" />}
        </button>

        <div className="min-w-0 flex-1 leading-tight">
          {slotsTall <= 1 ? (
            <div className="flex items-center gap-0.5 min-w-0">
              {isReusable && (
                <Repeat2
                  className={`h-2.5 w-2.5 shrink-0 ${
                    isCompleted ? 'text-slate-400' : colors.meta
                  }`}
                />
              )}
              <p
                title={`${schedule.title} (${startTime}–${effectiveEndTime})`}
                className={`text-[10.5px] font-semibold truncate ${colors.title}`}
              >
                {schedule.title}
              </p>
            </div>
          ) : slotsTall === 2 ? (
            <>
              <div className="flex items-center gap-0.5 min-w-0">
                {isReusable && (
                  <Repeat2
                    className={`h-2.5 w-2.5 shrink-0 ${
                      isCompleted ? 'text-slate-400' : colors.meta
                    }`}
                  />
                )}
                <p
                  title={schedule.title}
                  className={`text-[11px] font-semibold leading-tight truncate ${colors.title}`}
                >
                  {schedule.title}
                </p>
              </div>
              <p
                className={`mt-0.5 text-[10px] font-medium truncate tabular-nums ${colors.meta}`}
              >
                {startTime}–{effectiveEndTime}
              </p>
            </>
          ) : (
            <>
              <div className="flex items-start gap-1 min-w-0">
                {isReusable && (
                  <Repeat2
                    className={`h-3 w-3 mt-0.5 shrink-0 ${
                      isCompleted ? 'text-slate-400' : colors.meta
                    }`}
                  />
                )}
                <p
                  title={schedule.title}
                  className={`text-[11.5px] font-semibold leading-snug line-clamp-2 ${colors.title}`}
                >
                  {schedule.title}
                </p>
              </div>
              <p
                className={`mt-0.5 text-[10px] font-semibold truncate tabular-nums ${colors.meta}`}
              >
                {startTime}–{effectiveEndTime}
              </p>
              <p className={`text-[9.5px] truncate tabular-nums opacity-80 ${colors.meta}`}>
                {formatDurationLabel(startTime, effectiveEndTime)}
              </p>
              {slotsTall >= 5 && schedule.description && (
                <p className="mt-1 text-[10px] leading-snug text-slate-600/85 line-clamp-2">
                  {schedule.description}
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Acciones rápidas discretas al pasar el cursor (esquina inferior derecha para no tapar el título) */}
      <div
        className="hidden sm:group-hover:flex absolute bottom-2 right-1 z-20 items-center gap-0.5 bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-lg px-0.5 py-0.5 shadow-soft"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onEditSchedule(schedule)}
          className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-md"
          title="Editar programación"
          aria-label={`Editar programación de ${schedule.title}`}
        >
          <Pencil className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => onDeleteSchedule(schedule)}
          className="p-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md"
          title="Eliminar programación"
          aria-label={`Eliminar programación de ${schedule.title}`}
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>

      {/* Tirador inferior para ajustar la duración en intervalos de 30 minutos (deshabilitado en días cerrados) */}
      {!isPastDay && (
        <div
          data-testid={`resize-handle-${schedule.id}`}
          onPointerDown={handleResizePointerDown}
          onClick={(e) => e.stopPropagation()}
          title="Arrastra para ajustar la duración (intervalos de 30 min)"
          className="absolute inset-x-0 bottom-0 h-2.5 cursor-ns-resize flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-black/5 transition-opacity"
        >
          <span className="h-[3px] w-7 rounded-full bg-slate-400/75" />
        </div>
      )}
    </div>
  );
}
