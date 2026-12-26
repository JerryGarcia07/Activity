import { useMemo } from 'react';
import { Clock, Lock } from 'lucide-react';
import {
  formatDurationLabel,
  generateHalfHourTimeOptions,
  getMondayOfWeek,
  getWeekDays,
  isDateInPast,
  MINUTES_PER_DAY,
  minutesToTime,
  parseIsoDateLocal,
  timeToMinutes,
  toIsoDateString,
  WeekDayInfo,
} from '../../utils/calendar';

const START_OPTIONS = generateHalfHourTimeOptions(false); // 00:00 .. 23:30
const END_OPTIONS = generateHalfHourTimeOptions(true).slice(1); // 00:30 .. 24:00
const QUICK_START_TIMES = ['08:00', '10:00', '15:00', '18:00'] as const;
const QUICK_DURATIONS = [
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '1 h' },
  { minutes: 90, label: '1 h 30' },
  { minutes: 120, label: '2 h' },
  { minutes: 180, label: '3 h' },
] as const;

interface QuickScheduleFieldsProps {
  idPrefix: string;
  weekDays?: WeekDayInfo[];
  scheduledDate: string;
  startTime: string;
  endTime: string;
  originalDate?: string | null;
  onDateChange: (nextDate: string) => void;
  onStartTimeChange: (nextStart: string) => void;
  onEndTimeChange: (nextEnd: string) => void;
}

export function QuickScheduleFields({
  idPrefix,
  weekDays,
  scheduledDate,
  startTime,
  endTime,
  originalDate = null,
  onDateChange,
  onStartTimeChange,
  onEndTimeChange,
}: QuickScheduleFieldsProps) {
  const todayIso = toIsoDateString(new Date());
  const todayDate = useMemo(() => parseIsoDateLocal(todayIso), [todayIso]);

  const effectiveWeekDays = useMemo(() => {
    if (weekDays && weekDays.length === 7) return weekDays;
    return getWeekDays(getMondayOfWeek(todayDate), todayDate);
  }, [weekDays, todayDate]);

  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);
  const currentDurationMinutes = Math.max(30, endMinutes - startMinutes);

  const validEndOptions = useMemo(() => {
    return END_OPTIONS.filter((opt) => timeToMinutes(opt) > startMinutes);
  }, [startMinutes]);

  const isExistingPast = Boolean(originalDate && isDateInPast(originalDate));
  const isSelectedBlocked = Boolean(
    scheduledDate &&
      scheduledDate !== originalDate &&
      isDateInPast(scheduledDate, todayDate)
  );

  const handleQuickStart = (time: string) => {
    const nextStartMins = timeToMinutes(time);
    const nextEndMins = Math.min(
      MINUTES_PER_DAY,
      nextStartMins + currentDurationMinutes
    );
    const finalEndMins =
      nextEndMins > nextStartMins
        ? nextEndMins
        : Math.min(MINUTES_PER_DAY, nextStartMins + 30);

    onStartTimeChange(time);
    onEndTimeChange(minutesToTime(finalEndMins));
  };

  const handleQuickDuration = (durationMins: number) => {
    const nextEndMins = Math.min(MINUTES_PER_DAY, startMinutes + durationMins);
    if (nextEndMins > startMinutes) {
      onEndTimeChange(minutesToTime(nextEndMins));
    }
  };

  const handleSelectStartChange = (nextStart: string) => {
    const nextStartMins = timeToMinutes(nextStart);
    onStartTimeChange(nextStart);
    if (endMinutes <= nextStartMins) {
      const adjustedEnd = Math.min(
        MINUTES_PER_DAY,
        nextStartMins + Math.max(30, currentDurationMinutes)
      );
      onEndTimeChange(
        minutesToTime(
          adjustedEnd > nextStartMins
            ? adjustedEnd
            : Math.min(MINUTES_PER_DAY, nextStartMins + 30)
        )
      );
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Chips táctiles de días de la semana visible */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-bold text-taupe">
            Día disponible
          </span>
          <span className="text-[10px] font-semibold text-muted">
            Solo hoy y próximos días
          </span>
        </div>

        <div
          className="grid grid-cols-7 gap-1"
          role="group"
          aria-label="Seleccionar día de la semana"
        >
          {effectiveWeekDays.map((day) => {
            const isSelected = scheduledDate === day.isoDate;
            const isBlocked = day.isPast && day.isoDate !== originalDate;

            return (
              <button
                key={day.isoDate}
                type="button"
                disabled={isBlocked}
                data-testid={`${idPrefix}-day-chip-${day.isoDate}`}
                onClick={() => onDateChange(day.isoDate)}
                title={
                  isBlocked
                    ? 'Día cerrado (pasado)'
                    : day.isToday
                      ? `Hoy, ${day.fullName} ${day.dayNumber}`
                      : `${day.fullName} ${day.dayNumber}`
                }
                className={`flex flex-col items-center justify-center rounded-xl py-2 px-0.5 border text-center transition-all select-none ${
                  isBlocked
                    ? 'bg-closed-pattern border-sand/80 text-muted/70 cursor-not-allowed opacity-75'
                    : isSelected
                      ? 'bg-solar border-solar text-white shadow-sm'
                      : day.isToday
                        ? 'bg-[#FFF7F0] border-solar/50 text-solar hover:bg-peachTint'
                        : 'bg-white border-sand text-espresso hover:bg-peachTint/70'
                }`}
              >
                <span className="text-[9px] font-extrabold uppercase leading-none">
                  {day.shortName}
                </span>
                <span className="mt-1 text-xs font-extrabold leading-none tabular-nums">
                  {isBlocked ? (
                    <Lock className="h-3 w-3 mx-auto opacity-75" />
                  ) : (
                    day.dayNumber
                  )}
                </span>
                {day.isToday && !isBlocked && (
                  <span
                    className={`mt-1 h-1 w-1 rounded-full ${
                      isSelected ? 'bg-white' : 'bg-solar'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selector de fecha exacto (para cualquier otra semana futura) */}
      <div>
        <label
          htmlFor={`${idPrefix}-date`}
          className="block text-[11px] font-bold text-taupe mb-1"
        >
          Otra fecha
        </label>
        <input
          id={`${idPrefix}-date`}
          type="date"
          min={isExistingPast ? undefined : todayIso}
          value={scheduledDate}
          onChange={(e) => onDateChange(e.target.value)}
          className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs font-semibold text-espresso focus:border-solar focus:ring-4 focus:ring-solar/15 focus:outline-none"
        />
        {isSelectedBlocked && (
          <p className="mt-1 text-[11px] font-medium text-rose-600">
            Este día ya terminó; no se pueden agregar más tareas.
          </p>
        )}
      </div>

      {/* Atajos rápidos de hora de inicio */}
      <div>
        <span className="block text-[11px] font-bold text-taupe mb-1.5">
          Hora rápida
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {QUICK_START_TIMES.map((time) => {
            const isActive = startTime === time;
            return (
              <button
                key={time}
                type="button"
                data-testid={`${idPrefix}-quick-time-${time}`}
                onClick={() => handleQuickStart(time)}
                className={`rounded-xl border py-1.5 text-xs font-bold tabular-nums transition-all ${
                  isActive
                    ? 'bg-solar border-solar text-white shadow-sm'
                    : 'bg-white border-sand text-espresso hover:bg-peachTint/70'
                }`}
              >
                {time}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selectores exactos de inicio y fin */}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label
            htmlFor={`${idPrefix}-start`}
            className="block text-[11px] font-bold text-taupe mb-1"
          >
            Hora de inicio
          </label>
          <select
            id={`${idPrefix}-start`}
            value={startTime}
            onChange={(e) => handleSelectStartChange(e.target.value)}
            className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs font-semibold text-espresso tabular-nums focus:border-solar focus:outline-none"
          >
            {START_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-end`}
            className="block text-[11px] font-bold text-taupe mb-1"
          >
            Hora de fin
          </label>
          <select
            id={`${idPrefix}-end`}
            value={endTime}
            onChange={(e) => onEndTimeChange(e.target.value)}
            className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs font-semibold text-espresso tabular-nums focus:border-solar focus:outline-none"
          >
            {validEndOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Atajos de duración */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-bold text-taupe">Duración</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-peachTint px-2 py-0.5 text-[10.5px] font-bold text-solar tabular-nums">
            <Clock className="h-3 w-3" />
            {startTime}–{endTime} · {formatDurationLabel(startTime, endTime)}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_DURATIONS.map((opt) => {
            const disabled = startMinutes + opt.minutes > MINUTES_PER_DAY;
            const isActive = currentDurationMinutes === opt.minutes;
            return (
              <button
                key={opt.minutes}
                type="button"
                disabled={disabled}
                data-testid={`${idPrefix}-duration-${opt.minutes}`}
                onClick={() => handleQuickDuration(opt.minutes)}
                className={`flex-1 min-w-[3.4rem] rounded-xl border py-1.5 px-2 text-[11px] font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                  isActive
                    ? 'bg-espresso border-espresso text-white'
                    : 'bg-white border-sand text-taupe hover:bg-peachTint/70 hover:text-espresso'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
