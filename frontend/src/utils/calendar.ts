import { TaskScheduleInstance } from '../types/task';

export const SLOT_MINUTES = 30;
export const SLOTS_PER_DAY = 48;
export const MINUTES_PER_DAY = 1440;
export const SLOT_HEIGHT_PX = 28; // 56px por hora, 1344px las 24 horas

export const DAY_NAMES_FULL = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
] as const;

export const DAY_NAMES_SHORT = [
  'Lun',
  'Mar',
  'Mié',
  'Jue',
  'Vie',
  'Sáb',
  'Dom',
] as const;

const MONTH_NAMES_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const;

export interface WeekDayInfo {
  isoDate: string;
  date: Date;
  dayIndex: number; // 0 = Lunes .. 6 = Domingo
  shortName: string;
  fullName: string;
  dayNumber: number;
  monthShort: string;
  isToday: boolean;
  isPast: boolean;
  isWeekend: boolean;
}

export function isDateInPast(
  isoDate: string,
  todayReference: Date = new Date()
): boolean {
  return isoDate < toIsoDateString(todayReference);
}

export function toIsoDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseIsoDateLocal(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Calcula siempre el lunes de la semana correspondiente a la fecha dada.
 * La semana empieza el lunes (índice 0) y termina el domingo (índice 6).
 */
export function getMondayOfWeek(referenceDate: Date): Date {
  const jsDay = referenceDate.getDay(); // 0 = Domingo, 1 = Lunes, ..., 6 = Sábado
  const offsetToMonday = (jsDay + 6) % 7;
  return new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - offsetToMonday
  );
}

export function addDays(baseDate: Date, days: number): Date {
  return new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + days
  );
}

export function getWeekDays(
  weekMonday: Date,
  todayReference: Date = new Date()
): WeekDayInfo[] {
  const monday = getMondayOfWeek(weekMonday);
  const todayIso = toIsoDateString(todayReference);

  return Array.from({ length: 7 }, (_, index) => {
    const current = addDays(monday, index);
    const isoDate = toIsoDateString(current);
    return {
      isoDate,
      date: current,
      dayIndex: index,
      shortName: DAY_NAMES_SHORT[index],
      fullName: DAY_NAMES_FULL[index],
      dayNumber: current.getDate(),
      monthShort: MONTH_NAMES_SHORT[current.getMonth()],
      isToday: isoDate === todayIso,
      isPast: isoDate < todayIso,
      isWeekend: index >= 5,
    };
  });
}

export function formatWeekRangeLabel(weekDays: WeekDayInfo[]): string {
  if (weekDays.length !== 7) return '';
  const first = weekDays[0];
  const last = weekDays[6];
  const firstYear = first.date.getFullYear();
  const lastYear = last.date.getFullYear();

  if (firstYear !== lastYear) {
    return `${first.dayNumber} ${first.monthShort} ${firstYear} – ${last.dayNumber} ${last.monthShort} ${lastYear}`;
  }

  if (first.monthShort !== last.monthShort) {
    return `${first.dayNumber} ${first.monthShort} – ${last.dayNumber} ${last.monthShort} ${firstYear}`;
  }

  return `${first.dayNumber} – ${last.dayNumber} ${first.monthShort} ${firstYear}`;
}

export function formatReadableDate(isoDate: string): string {
  const d = parseIsoDateLocal(isoDate);
  const dayIdx = (d.getDay() + 6) % 7;
  return `${DAY_NAMES_SHORT[dayIdx]} ${d.getDate()} ${MONTH_NAMES_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatShortDate(isoDate: string): string {
  const d = parseIsoDateLocal(isoDate);
  const dayIdx = (d.getDay() + 6) % 7;
  return `${DAY_NAMES_SHORT[dayIdx]} ${d.getDate()} ${MONTH_NAMES_SHORT[d.getMonth()]}`;
}

export function timeToMinutes(time: string): number {
  const [hoursStr, minutesStr] = time.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (hours === 24 && minutes === 0) return MINUTES_PER_DAY;
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(MINUTES_PER_DAY, totalMinutes));
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function snapMinutesToHalfHour(minutes: number): number {
  return Math.round(minutes / SLOT_MINUTES) * SLOT_MINUTES;
}

export function formatDurationLabel(startTime: string, endTime: string): string {
  const diff = Math.max(0, timeToMinutes(endTime) - timeToMinutes(startTime));
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  if (hours === 0) return `${mins} min`;
  if (mins === 0) return `${hours} h`;
  return `${hours} h ${mins} min`;
}

export function generateHalfHourTimeOptions(includeEndOfDay24: boolean): string[] {
  const count = includeEndOfDay24 ? SLOTS_PER_DAY + 1 : SLOTS_PER_DAY;
  return Array.from({ length: count }, (_, idx) =>
    minutesToTime(idx * SLOT_MINUTES)
  );
}

/**
 * Calcula el nuevo horario (startTime, endTime) al soltar una tarea o instancia en un intervalo del calendario.
 * Ajusta a múltiplos de 30 minutos y garantiza mantenerse dentro de 00:00 a 24:00.
 */
export function calculateDroppedSchedule(params: {
  slotIndex: number;
  existingStartTime: string | null;
  existingEndTime: string | null;
  grabOffsetSlots?: number;
}): { startTime: string; endTime: string } {
  const {
    slotIndex,
    existingStartTime,
    existingEndTime,
    grabOffsetSlots = 0,
  } = params;

  const safeSlot = Math.max(0, Math.min(SLOTS_PER_DAY - 1, slotIndex));

  // Si viene desde el panel de pendientes/reutilizables: 1 hora por defecto (o 30 min en 23:30)
  if (!existingStartTime || !existingEndTime) {
    const startMinutes = safeSlot * SLOT_MINUTES;
    const endMinutes = Math.min(MINUTES_PER_DAY, startMinutes + 60);
    return {
      startTime: minutesToTime(startMinutes),
      endTime: minutesToTime(endMinutes),
    };
  }

  // Si ya estaba programada, conservamos su duración ajustando límites entre 00:00 y 24:00
  const currentDuration = Math.max(
    SLOT_MINUTES,
    timeToMinutes(existingEndTime) - timeToMinutes(existingStartTime)
  );
  const targetStartSlot = safeSlot - grabOffsetSlots;
  const rawStartMinutes = snapMinutesToHalfHour(targetStartSlot * SLOT_MINUTES);
  const maxStartMinutes = Math.max(0, MINUTES_PER_DAY - currentDuration);
  const clampedStartMinutes = Math.max(
    0,
    Math.min(maxStartMinutes, rawStartMinutes)
  );
  const clampedEndMinutes = Math.min(
    MINUTES_PER_DAY,
    clampedStartMinutes + currentDuration
  );

  return {
    startTime: minutesToTime(clampedStartMinutes),
    endTime: minutesToTime(clampedEndMinutes),
  };
}

/**
 * Ajusta la hora de fin al redimensionar una tarea en intervalos de 30 min dentro de [start + 30, 1440].
 */
export function clampResizedEndMinutes(
  startMinutes: number,
  rawEndMinutes: number
): number {
  const snapped = snapMinutesToHalfHour(rawEndMinutes);
  const minEnd = Math.min(MINUTES_PER_DAY, startMinutes + SLOT_MINUTES);
  return Math.max(minEnd, Math.min(MINUTES_PER_DAY, snapped));
}

export interface WeeklyProgressSummary {
  total: number;
  completed: number;
  percentage: number;
  message: string;
  isComplete: boolean;
}

/**
 * Calcula el progreso semanal considerando únicamente las programaciones
 * cuya fecha cae dentro de los días de la semana visible.
 */
export function computeWeeklyProgress(
  schedules: TaskScheduleInstance[],
  weekDays: WeekDayInfo[]
): WeeklyProgressSummary {
  if (weekDays.length === 0) {
    return {
      total: 0,
      completed: 0,
      percentage: 0,
      message:
        'Aún no tienes tareas programadas esta semana. Agrega o arrastra tareas desde "TAREAS DISPONIBLES".',
      isComplete: false,
    };
  }

  const weekDates = new Set(weekDays.map((day) => day.isoDate));
  const weekSchedules = schedules.filter((s) => weekDates.has(s.scheduledDate));
  const total = weekSchedules.length;
  const completed = weekSchedules.filter(
    (s) => s.status === 'completed'
  ).length;

  if (total === 0) {
    return {
      total: 0,
      completed: 0,
      percentage: 0,
      message:
        'Aún no tienes tareas programadas esta semana. Agrega o arrastra tareas desde "TAREAS DISPONIBLES".',
      isComplete: false,
    };
  }

  const percentage = Math.round((completed / total) * 100);
  const isComplete = completed === total;

  let message: string;
  if (isComplete) {
    message =
      '¡Felicidades! Completaste todas tus tareas de la semana. ¡Sigue con ese ritmo!';
  } else if (percentage >= 50) {
    message = '¡Vas muy bien! Cada tarea completada te acerca a tu meta.';
  } else if (percentage >= 1) {
    message = '¡Buen comienzo! Ya diste el primer paso, sigue así.';
  } else {
    message = '¡Hoy es un gran día para empezar! Completa tu primera tarea.';
  }

  return {
    total,
    completed,
    percentage,
    message,
    isComplete,
  };
}

export interface PositionedSchedule {
  schedule: TaskScheduleInstance;
  startMinutes: number;
  endMinutes: number;
  column: number;
  totalColumns: number;
}

/**
 * Calcula columnas paralelas para programaciones que se solapan en el mismo día.
 */
export function computeDayOverlapLayout(
  daySchedules: TaskScheduleInstance[]
): PositionedSchedule[] {
  const valid = daySchedules
    .map((schedule) => ({
      schedule,
      startMinutes: timeToMinutes(schedule.startTime),
      endMinutes: timeToMinutes(schedule.endTime),
    }))
    .sort((a, b) => {
      if (a.startMinutes !== b.startMinutes) {
        return a.startMinutes - b.startMinutes;
      }
      return b.endMinutes - a.endMinutes;
    });

  const results: PositionedSchedule[] = [];
  let cluster: typeof valid = [];
  let clusterMaxEnd = -1;

  const flushCluster = (items: typeof valid) => {
    if (items.length === 0) return;
    const columnEndTimes: number[] = [];
    const assignedColumns: number[] = [];

    for (const item of items) {
      let placedCol = columnEndTimes.findIndex(
        (endTime) => endTime <= item.startMinutes
      );
      if (placedCol === -1) {
        placedCol = columnEndTimes.length;
        columnEndTimes.push(item.endMinutes);
      } else {
        columnEndTimes[placedCol] = item.endMinutes;
      }
      assignedColumns.push(placedCol);
    }

    const totalColumns = columnEndTimes.length;
    items.forEach((item, index) => {
      results.push({
        schedule: item.schedule,
        startMinutes: item.startMinutes,
        endMinutes: item.endMinutes,
        column: assignedColumns[index],
        totalColumns,
      });
    });
  };

  for (const item of valid) {
    if (cluster.length === 0) {
      cluster.push(item);
      clusterMaxEnd = item.endMinutes;
    } else if (item.startMinutes < clusterMaxEnd) {
      cluster.push(item);
      clusterMaxEnd = Math.max(clusterMaxEnd, item.endMinutes);
    } else {
      flushCluster(cluster);
      cluster = [item];
      clusterMaxEnd = item.endMinutes;
    }
  }
  flushCluster(cluster);

  return results;
}
