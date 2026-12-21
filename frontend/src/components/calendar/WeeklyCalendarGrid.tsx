import { useEffect, useMemo, useRef, useState } from 'react';
import { TaskScheduleInstance } from '../../types/task';
import {
  computeDayOverlapLayout,
  formatDurationLabel,
  SLOT_HEIGHT_PX,
  SLOT_MINUTES,
  SLOTS_PER_DAY,
  timeToMinutes,
  WeekDayInfo,
} from '../../utils/calendar';
import { CalendarSlot } from './CalendarSlot';
import { ScheduledTaskBlock } from './ScheduledTaskBlock';

export interface DropPreviewState {
  isoDate: string;
  startTime: string;
  endTime: string;
  title: string;
}

interface WeeklyCalendarGridProps {
  weekDays: WeekDayInfo[];
  schedules: TaskScheduleInstance[];
  dropPreview: DropPreviewState | null;
  onToggleStatus: (schedule: TaskScheduleInstance) => void;
  onEditSchedule: (schedule: TaskScheduleInstance) => void;
  onDeleteSchedule: (schedule: TaskScheduleInstance) => void;
  onResizeSchedule: (
    schedule: TaskScheduleInstance,
    newEndTime: string
  ) => void;
}

const HOURS = Array.from({ length: 24 }, (_, idx) => idx);
const SLOT_INDICES = Array.from({ length: SLOTS_PER_DAY }, (_, idx) => idx);

export function WeeklyCalendarGrid({
  weekDays,
  schedules,
  dropPreview,
  onToggleStatus,
  onEditSchedule,
  onDeleteSchedule,
  onResizeSchedule,
}: WeeklyCalendarGridProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [nowMinutes, setNowMinutes] = useState<number>(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = new Date();
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  // Posicionar inicialmente alrededor de las 07:30 manteniendo acceso completo 00:00–24:00
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 15 * SLOT_HEIGHT_PX;
    }
  }, []);

  const schedulesByDate = useMemo(() => {
    const map = new Map<string, TaskScheduleInstance[]>();
    for (const day of weekDays) {
      map.set(day.isoDate, []);
    }
    for (const schedule of schedules) {
      if (map.has(schedule.scheduledDate)) {
        map.get(schedule.scheduledDate)?.push(schedule);
      }
    }
    return map;
  }, [weekDays, schedules]);

  const totalDayHeightPx = SLOTS_PER_DAY * SLOT_HEIGHT_PX;
  const nowTopPx = (nowMinutes / SLOT_MINUTES) * SLOT_HEIGHT_PX;

  return (
    <div
      ref={scrollContainerRef}
      data-testid="weekly-calendar-scroll"
      className="flex-1 overflow-auto bg-white"
    >
      {/* En móvil/tablet conserva columnas amplias y legibles con scroll horizontal; en escritorio se ajusta al 100% */}
      <div className="min-w-[812px] lg:min-w-0">
        {/* Cabecera fija con los 7 días de lunes a domingo */}
        <div className="sticky top-0 z-20 flex bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_1px_0_rgba(15,23,42,0.03)]">
          <div className="sticky left-0 z-30 w-14 sm:w-16 shrink-0 bg-white/95 border-r border-slate-200/80 flex items-center justify-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Hora
            </span>
          </div>

          <div className="grid flex-1 grid-cols-7 divide-x divide-slate-200/70">
            {weekDays.map((day) => {
              const count = schedulesByDate.get(day.isoDate)?.length ?? 0;
              return (
                <div
                  key={day.isoDate}
                  className={`px-2 py-2.5 text-center transition-colors ${
                    day.isToday
                      ? 'bg-indigo-50/55'
                      : day.isWeekend
                        ? 'bg-slate-50/60'
                        : ''
                  }`}
                >
                  <span
                    className={`block text-[10.5px] font-bold uppercase tracking-wider ${
                      day.isToday ? 'text-indigo-600' : 'text-slate-400'
                    }`}
                  >
                    {day.shortName}
                  </span>
                  <div className="mt-1 inline-flex items-center justify-center gap-1.5">
                    <span
                      className={`inline-flex h-7 min-w-[1.75rem] items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums ${
                        day.isToday
                          ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                          : 'text-slate-800'
                      }`}
                    >
                      {day.dayNumber}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400">
                      {day.monthShort}
                    </span>
                  </div>
                  {count > 0 && (
                    <div className="mt-1 flex justify-center">
                      <span
                        className={`text-[10px] font-semibold px-1.5 rounded-full tabular-nums ${
                          day.isToday
                            ? 'bg-indigo-100/80 text-indigo-700'
                            : 'text-slate-400'
                        }`}
                      >
                        {count} {count === 1 ? 'tarea' : 'tareas'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Cuerpo de 24 horas (00:00 a 24:00) con 48 intervalos de 30 minutos */}
        <div className="flex pb-6">
          {/* Columna lateral fija de horas */}
          <div
            style={{ height: `${totalDayHeightPx}px` }}
            className="sticky left-0 z-10 w-14 sm:w-16 shrink-0 bg-white border-r border-slate-200/80 select-none relative"
          >
            {HOURS.map((hour) => (
              <div
                key={hour}
                style={{
                  top: `${hour * 2 * SLOT_HEIGHT_PX}px`,
                  height: `${2 * SLOT_HEIGHT_PX}px`,
                }}
                className="absolute inset-x-0 pr-2 text-right"
              >
                <span className="inline-block -translate-y-2 text-[11px] font-medium text-slate-400 tabular-nums">
                  {hour === 0
                    ? '00:00'
                    : `${String(hour).padStart(2, '0')}:00`}
                </span>
              </div>
            ))}
            <div
              style={{ top: `${totalDayHeightPx}px` }}
              className="absolute inset-x-0 pr-2 text-right"
            >
              <span className="inline-block -translate-y-2 text-[11px] font-medium text-slate-400 tabular-nums">
                24:00
              </span>
            </div>
          </div>

          {/* 7 columnas diarias (lunes a domingo) */}
          <div className="grid flex-1 grid-cols-7 divide-x divide-slate-200/70 border-b border-slate-200/80">
            {weekDays.map((day) => {
              const daySchedules = schedulesByDate.get(day.isoDate) ?? [];
              const positioned = computeDayOverlapLayout(daySchedules);
              const previewForDay =
                dropPreview?.isoDate === day.isoDate ? dropPreview : null;

              let previewTop = 0;
              let previewHeight = 0;
              if (previewForDay) {
                const pStart = timeToMinutes(previewForDay.startTime);
                const pEnd = timeToMinutes(previewForDay.endTime);
                previewTop = (pStart / SLOT_MINUTES) * SLOT_HEIGHT_PX;
                previewHeight =
                  ((pEnd - pStart) / SLOT_MINUTES) * SLOT_HEIGHT_PX;
              }

              return (
                <div
                  key={day.isoDate}
                  data-testid={`day-column-${day.isoDate}`}
                  style={{ height: `${totalDayHeightPx}px` }}
                  className="relative"
                >
                  {SLOT_INDICES.map((slotIndex) => (
                    <CalendarSlot
                      key={slotIndex}
                      isoDate={day.isoDate}
                      slotIndex={slotIndex}
                      isToday={day.isToday}
                      isWeekend={day.isWeekend}
                    />
                  ))}

                  {/* Indicador sutil de hora actual en el día de hoy */}
                  {day.isToday && (
                    <div
                      aria-hidden="true"
                      style={{ top: `${nowTopPx}px` }}
                      className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                    >
                      <span className="h-2.5 w-2.5 -ml-1 rounded-full bg-rose-500 ring-2 ring-white shadow-sm" />
                      <span className="flex-1 h-[2px] bg-rose-500/80" />
                    </div>
                  )}

                  {previewForDay && (
                    <div
                      style={{
                        top: `${previewTop + 2}px`,
                        height: `${Math.max(24, previewHeight - 4)}px`,
                      }}
                      className="pointer-events-none absolute inset-x-1 z-20 rounded-xl border-2 border-dashed border-indigo-400 bg-indigo-50/70 px-2 py-1 flex flex-col justify-center"
                    >
                      <span className="text-[10.5px] font-bold text-indigo-800 truncate tabular-nums">
                        {previewForDay.startTime}–{previewForDay.endTime} ·{' '}
                        {formatDurationLabel(
                          previewForDay.startTime,
                          previewForDay.endTime
                        )}
                      </span>
                    </div>
                  )}

                  {positioned.map((item) => (
                    <ScheduledTaskBlock
                      key={item.schedule.id}
                      positioned={item}
                      onToggleStatus={onToggleStatus}
                      onEditSchedule={onEditSchedule}
                      onDeleteSchedule={onDeleteSchedule}
                      onResizeEnd={onResizeSchedule}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
