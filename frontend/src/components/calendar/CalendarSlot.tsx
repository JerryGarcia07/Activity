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
              ? 'border-t border-sand'
              : isToday
                ? 'border-t border-solar/15'
                : 'border-t border-sandLight'
            : isPast
              ? 'border-t border-dashed border-sand/70'
              : isToday
                ? 'border-t border-dashed border-solar/10'
                : 'border-t border-dashed border-sandLight/70'
      } ${
        isPast
          ? 'bg-transparent cursor-not-allowed'
          : isOver
            ? 'bg-solar/15'
            : isToday
              ? 'bg-transparent hover:bg-solar/10'
              : 'bg-transparent hover:bg-solar/[0.06]'
      }`}
    />
  );
});
