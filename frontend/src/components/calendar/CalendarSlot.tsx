import { memo } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SLOT_HEIGHT_PX } from '../../utils/calendar';

interface CalendarSlotProps {
  isoDate: string;
  slotIndex: number;
  isToday: boolean;
  isWeekend: boolean;
}

export const CalendarSlot = memo(function CalendarSlot({
  isoDate,
  slotIndex,
  isToday,
  isWeekend,
}: CalendarSlotProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `slot:${isoDate}:${slotIndex}`,
    data: {
      type: 'calendar-slot',
      isoDate,
      slotIndex,
    },
  });

  const isHourStart = slotIndex % 2 === 0;

  return (
    <div
      ref={setNodeRef}
      data-testid={`slot-${isoDate}-${slotIndex}`}
      style={{ height: `${SLOT_HEIGHT_PX}px` }}
      className={`w-full transition-colors duration-100 ${
        slotIndex === 0
          ? ''
          : isHourStart
            ? 'border-t border-slate-200/80'
            : 'border-t border-dashed border-slate-100'
      } ${
        isOver
          ? 'bg-indigo-100/55'
          : isToday
            ? 'bg-indigo-50/[0.22] hover:bg-indigo-50/50'
            : isWeekend
              ? 'bg-slate-50/55 hover:bg-slate-100/55'
              : 'bg-transparent hover:bg-slate-50/75'
      }`}
    />
  );
});
