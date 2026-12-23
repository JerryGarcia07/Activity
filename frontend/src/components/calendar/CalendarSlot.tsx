import { memo } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SLOT_HEIGHT_PX } from '../../utils/calendar';

interface CalendarSlotProps {
  isoDate: string;
  slotIndex: number;
  isToday: boolean;
  isPast: boolean;
}

export const CalendarSlot = memo(function CalendarSlot({
  isoDate,
  slotIndex,
  isToday,
  isPast,
}: CalendarSlotProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `slot:${isoDate}:${slotIndex}`,
    // Mantener activo para que la detección de colisión sepa con exactitud que el puntero está sobre un día cerrado
    // y no "salte" accidentalmente al día abierto vecino. El bloqueo real se aplica en WeeklyPlanner.
    data: {
      type: 'calendar-slot',
      isoDate,
      slotIndex,
      isPast,
    },
  });

  const isHourStart = slotIndex % 2 === 0;

  return (
    <div
      ref={setNodeRef}
      data-testid={`slot-${isoDate}-${slotIndex}`}
      data-closed={isPast ? 'true' : undefined}
      style={{ height: `${SLOT_HEIGHT_PX}px` }}
      title={
        isPast
          ? 'Este día ya terminó; no se pueden agregar ni mover tareas aquí.'
          : undefined
      }
      className={`w-full transition-colors duration-100 ${
        slotIndex === 0
          ? ''
          : isHourStart
            ? isPast
              ? 'border-t border-slate-300/85'
              : isToday
                ? 'border-t border-indigo-200/80'
                : 'border-t border-slate-200/80'
            : isPast
              ? 'border-t border-dashed border-slate-300/55'
              : isToday
                ? 'border-t border-dashed border-indigo-200/45'
                : 'border-t border-dashed border-slate-100'
      } ${
        isPast
          ? 'bg-transparent cursor-not-allowed'
          : isOver
            ? 'bg-indigo-100/75'
            : isToday
              ? 'bg-transparent hover:bg-indigo-100/55'
              : 'bg-transparent hover:bg-slate-50/90'
      }`}
    />
  );
});
