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
import { getSolidTaskColor } from '../../utils/taskColors';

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
  const solid = getSolidTaskColor(
    schedule.color,
    schedule.taskId,
    isCompleted,
    isPastDay
  );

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
      data-color={solid.backgroundColor}
      style={{
        top: `${topPx + 2}px`,
        height: `${Math.max(24, heightPx - 4)}px`,
        left: `calc(${leftPercent}% + 3px)`,
        width: `calc(${widthPercent}% - 6px)`,
        backgroundColor: solid.backgroundColor,
        borderColor: solid.borderColor,
        color: solid.textColor,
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
      className={`group absolute z-10 flex flex-col justify-start overflow-hidden rounded-xl border pl-2.5 pr-1.5 py-1 shadow-sm select-none transition-shadow duration-150 ${
        isDragging
          ? 'opacity-30 shadow-none scale-[0.98]'
          : isPastDay
            ? 'cursor-not-allowed'
            : 'cursor-grab active:cursor-grabbing hover:shadow-md hover:z-20'
      } ${liveEndMinutes !== null ? 'z-30 ring-2 ring-slate-900 shadow-md' : ''}`}
      title={
        isPastDay
          ? 'Día cerrado — puedes revisar o marcar el estado de esta tarea, pero no agregar ni mover tareas en fechas pasadas.'
          : `${schedule.title} (${startTime}–${effectiveEndTime})`
      }
    >
      {/* Barra vertical sólida izquierda integrada al color de la tarjeta */}
      <span
        aria-hidden="true"
        style={{ backgroundColor: solid.accentColor }}
        className="absolute inset-y-0 left-0 w-1"
      />

      <div className="flex items-start gap-1.5 min-w-0">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(schedule);
          }}
          style={{
            backgroundColor: isCompleted ? '#10B981' : '#FFFFFF',
            borderColor: isCompleted ? '#047857' : solid.borderColor,
          }}
          className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border cursor-pointer transition-transform hover:scale-105"
          aria-label={
            isCompleted
              ? 'Marcar programación como pendiente'
              : 'Marcar programación como completada'
          }
        >
          {isCompleted && <Check className="h-2.5 w-2.5 text-white stroke-[3]" />}
        </button>

        <div className="min-w-0 flex-1 leading-tight text-white">
          {slotsTall <= 1 ? (
            <div className="flex items-center gap-1 min-w-0">
              {isReusable && (
                <Repeat2 className="h-2.5 w-2.5 shrink-0 text-white" />
              )}
              <p
                className={`text-[10.5px] font-semibold truncate text-white ${
                  isCompleted ? 'line-through' : ''
                }`}
              >
                {schedule.title}
              </p>
            </div>
          ) : slotsTall === 2 ? (
            <>
              <div className="flex items-center gap-1 min-w-0">
                {isReusable && (
                  <Repeat2 className="h-2.5 w-2.5 shrink-0 text-white" />
                )}
                <p
                  className={`text-[11px] font-semibold leading-tight truncate text-white ${
                    isCompleted ? 'line-through' : ''
                  }`}
                >
                  {schedule.title}
                </p>
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-1">
                <p
                  style={{ color: solid.metaTextColor }}
                  className="text-[10px] font-medium truncate tabular-nums"
                >
                  {startTime}–{effectiveEndTime}
                </p>
                {isCompleted && (
                  <span className="rounded bg-emerald-600 px-1 py-px text-[8.5px] font-bold uppercase tracking-wide text-white shrink-0">
                    Hecho
                  </span>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start gap-1 min-w-0">
                {isReusable && (
                  <Repeat2 className="h-3 w-3 mt-0.5 shrink-0 text-white" />
                )}
                <p
                  className={`text-[11.5px] font-semibold leading-snug line-clamp-2 text-white ${
                    isCompleted ? 'line-through' : ''
                  }`}
                >
                  {schedule.title}
                </p>
              </div>
              <p
                style={{ color: solid.metaTextColor }}
                className="mt-0.5 text-[10px] font-semibold truncate tabular-nums"
              >
                {startTime}–{effectiveEndTime}
              </p>
              <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
                <span
                  style={{ color: solid.metaTextColor }}
                  className="text-[9.5px] truncate tabular-nums"
                >
                  {formatDurationLabel(startTime, effectiveEndTime)}
                </span>
                {isCompleted && (
                  <span className="rounded bg-emerald-600 px-1.5 py-px text-[9px] font-bold uppercase tracking-wide text-white shrink-0">
                    Hecho
                  </span>
                )}
              </div>
              {slotsTall >= 5 && schedule.description && (
                <p
                  style={{ color: solid.metaTextColor }}
                  className="mt-1 text-[10px] leading-snug line-clamp-2"
                >
                  {schedule.description}
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Acciones rápidas sólidas al pasar el cursor */}
      <div
        className="hidden sm:group-hover:flex absolute bottom-2 right-1 z-20 items-center gap-0.5 bg-white border border-slate-200 rounded-lg px-0.5 py-0.5 shadow-sm"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onEditSchedule(schedule)}
          className="p-1 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-md"
          title="Editar programación"
          aria-label={`Editar programación de ${schedule.title}`}
        >
          <Pencil className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => onDeleteSchedule(schedule)}
          className="p-1 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-md"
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
          className="absolute inset-x-0 bottom-0 h-2.5 cursor-ns-resize flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <span className="h-[3px] w-7 rounded-full bg-white" />
        </div>
      )}
    </div>
  );
}
