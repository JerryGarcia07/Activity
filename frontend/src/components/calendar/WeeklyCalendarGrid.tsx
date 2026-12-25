import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { TaskScheduleInstance } from '../../types/task';
import {
  computeDayOverlapLayout,
  formatDurationLabel,
  minutesToTime,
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
  const currentTimeLabel = minutesToTime(nowMinutes);

  return (
    <div
      ref={scrollContainerRef}
      data-testid="weekly-calendar-scroll"
      className="flex-1 overflow-auto bg-white border-t border-sand"
    >
      {/* En móvil/tablet conserva columnas amplias y legibles con scroll horizontal; en escritorio se ajusta al 100% */}
      <div className="min-w-[812px] lg:min-w-0">
        {/* Cabecera fija con los 7 días de lunes a domingo */}
        <div className="sticky top-0 z-20 flex bg-softCream/95 backdrop-blur-md border-b border-sand">
          <div className="sticky left-0 z-30 w-14 sm:w-16 shrink-0 bg-softCream/95 border-r border-sandLight flex items-center justify-center">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted">
              Hora
            </span>
          </div>

          <div className="grid flex-1 grid-cols-7 divide-x divide-sandLight">
            {weekDays.map((day) => {
              const count = schedulesByDate.get(day.isoDate)?.length ?? 0;
              return (
                <div
                  key={day.isoDate}
                  data-testid={`day-header-${day.isoDate}`}
                  data-today={day.isToday ? 'true' : undefined}
                  data-closed={day.isPast ? 'true' : undefined}
                  title={
                    day.isPast
                      ? 'Día cerrado: este día ya terminó, no se pueden agregar ni mover tareas aquí.'
                      : day.isToday
                        ? 'Hoy'
                        : undefined
                  }
                  className={`relative px-2 py-2.5 text-center transition-colors ${
                    day.isToday
                      ? 'bg-[#FFF7F0] border-t-4 border-t-solar border-b-2 border-b-solar border-x-2 border-x-solar/20 z-10'
                      : day.isPast
                        ? 'bg-closed-pattern border-t-4 border-t-sand border-b border-b-sand'
                        : 'bg-softCream border-t-4 border-t-transparent'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span
                      className={`text-[10.5px] font-extrabold uppercase tracking-wider ${
                        day.isToday
                          ? 'text-solar'
                          : day.isPast
                            ? 'text-taupe'
                            : 'text-taupe'
                      }`}
                    >
                      {day.shortName}
                    </span>
                    {day.isToday && (
                      <span
                        data-testid="today-badge"
                        className="inline-flex items-center rounded-full bg-gradient-to-r from-solar to-pinkPop px-1.5 py-px text-[9px] font-extrabold uppercase tracking-wider text-white shadow-sm"
                      >
                        Hoy
                      </span>
                    )}
                    {day.isPast && (
                      <span
                        data-testid={`closed-badge-${day.isoDate}`}
                        className="inline-flex items-center gap-0.5 rounded-full bg-white/85 border border-sand px-1.5 py-px text-[9px] font-bold text-muted"
                      >
                        <Lock className="h-2.5 w-2.5" />
                        Cerrado
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 inline-flex items-center justify-center gap-1.5">
                    <span
                      className={`inline-flex h-7 min-w-[1.75rem] items-center justify-center rounded-full px-1.5 text-xs font-extrabold tabular-nums ${
                        day.isToday
                          ? 'bg-solar text-white shadow-warmBtn ring-4 ring-solar/20'
                          : day.isPast
                            ? 'text-taupe'
                            : 'text-espresso'
                      }`}
                    >
                      {day.dayNumber}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        day.isToday
                          ? 'text-solar'
                          : day.isPast
                            ? 'text-muted'
                            : 'text-muted'
                      }`}
                    >
                      {day.monthShort}
                    </span>
                  </div>

                  {count > 0 && (
                    <div className="mt-1 flex justify-center">
                      <span
                        className={`text-[10px] font-bold px-1.5 rounded-full tabular-nums ${
                          day.isToday
                            ? 'bg-peachTint text-solar'
                            : day.isPast
                              ? 'bg-white/80 text-taupe border border-sand'
                              : 'bg-creamTrack text-taupe'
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
            className="sticky left-0 z-10 w-14 sm:w-16 shrink-0 bg-softCream border-r border-sandLight select-none relative"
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
                <span className="inline-block -translate-y-2 text-[11px] font-semibold text-muted tabular-nums">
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
              <span className="inline-block -translate-y-2 text-[11px] font-semibold text-muted tabular-nums">
                24:00
              </span>
            </div>
          </div>

          {/* 7 columnas diarias (lunes a domingo) */}
          <div className="grid flex-1 grid-cols-7 divide-x divide-sandLight border-b border-sand">
            {weekDays.map((day) => {
              const daySchedules = schedulesByDate.get(day.isoDate) ?? [];
              const positioned = computeDayOverlapLayout(daySchedules);
              const previewForDay =
                !day.isPast && dropPreview?.isoDate === day.isoDate
                  ? dropPreview
                  : null;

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
                  data-today={day.isToday ? 'true' : undefined}
                  data-tour={day.isToday ? 'today-column' : undefined}
                  data-closed={day.isPast ? 'true' : undefined}
                  style={{ height: `${totalDayHeightPx}px` }}
                  className={`relative ${
                    day.isToday
                      ? 'bg-[#FFF7F0] border-x-2 border-solar/20 z-10'
                      : day.isPast
                        ? 'bg-closed-pattern'
                        : 'bg-white'
                  }`}
                >
                  {SLOT_INDICES.map((slotIndex) => (
                    <CalendarSlot
                      key={slotIndex}
                      isoDate={day.isoDate}
                      slotIndex={slotIndex}
                      isToday={day.isToday}
                      isPast={day.isPast}
                    />
                  ))}

                  {/* Indicador destacado de hora actual en el día de hoy */}
                  {day.isToday && nowTopPx >= 0 && nowTopPx <= totalDayHeightPx && (
                    <div
                      aria-hidden="true"
                      data-testid="current-time-indicator"
                      style={{ top: `${nowTopPx}px` }}
                      className="pointer-events-none absolute inset-x-0 z-20 flex items-center -translate-y-1/2"
                    >
                      <span className="h-2.5 w-2.5 -ml-1 rounded-full bg-solar ring-2 ring-white shadow-sm" />
                      <span className="flex-1 h-[2px] bg-solar/90" />
                      <span className="mr-0.5 rounded bg-solar px-1.5 py-px text-[9px] font-bold text-white tabular-nums shadow-sm">
                        {currentTimeLabel}
                      </span>
                    </div>
                  )}

                  {previewForDay && (
                    <div
                      style={{
                        top: `${previewTop + 2}px`,
                        height: `${Math.max(24, previewHeight - 4)}px`,
                      }}
                      className="pointer-events-none absolute inset-x-1 z-20 rounded-xl border-2 border-dashed border-solar bg-peachTint/85 px-2 py-1 flex flex-col justify-center"
                    >
                      <span className="text-[10.5px] font-bold text-espresso truncate tabular-nums">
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
                      isPastDay={day.isPast}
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
