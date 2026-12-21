import { AppError } from '../../middlewares/errorHandler';
import { TaskSchedule } from './task.types';

const TIME_PATTERN = /^(\d{2}):(\d{2})$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidIsoDate(dateStr: string): boolean {
  const match = DATE_PATTERN.exec(dateStr);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function parseTimeToMinutes(time: string): number {
  const match = TIME_PATTERN.exec(time);
  if (!match) {
    throw new AppError(`Formato de hora inválido: "${time}". Use HH:MM.`, 400);
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (hours === 24 && minutes === 0) {
    return 1440;
  }

  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw new AppError(
      `La hora "${time}" está fuera del rango permitido (00:00 a 24:00).`,
      400
    );
  }

  return hours * 60 + minutes;
}

export function formatMinutesToTime(totalMinutes: number): string {
  if (
    !Number.isInteger(totalMinutes) ||
    totalMinutes < 0 ||
    totalMinutes > 1440
  ) {
    throw new AppError(
      'Los minutos deben ser un entero entre 0 y 1440.',
      400
    );
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function validateScheduleConsistency(schedule: TaskSchedule): void {
  const { scheduledDate, startTime, endTime } = schedule;

  const allNull =
    scheduledDate === null && startTime === null && endTime === null;
  if (allNull) {
    return;
  }

  const allPresent =
    scheduledDate !== null && startTime !== null && endTime !== null;
  if (!allPresent) {
    throw new AppError(
      'Para programar una tarea se requieren fecha programada, hora de inicio y hora de finalización.',
      400
    );
  }

  if (!isValidIsoDate(scheduledDate)) {
    throw new AppError(
      `Fecha programada inválida: "${scheduledDate}". Use el formato YYYY-MM-DD.`,
      400
    );
  }

  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);

  if (startMinutes < 0 || startMinutes >= 1440) {
    throw new AppError(
      'La hora de inicio debe estar entre las 00:00 y las 23:30.',
      400
    );
  }

  if (endMinutes <= 0 || endMinutes > 1440) {
    throw new AppError(
      'La hora de finalización debe estar entre las 00:30 y las 24:00.',
      400
    );
  }

  if (startMinutes % 30 !== 0 || endMinutes % 30 !== 0) {
    throw new AppError(
      'Los horarios deben ajustarse a intervalos de 30 minutos (:00 o :30).',
      400
    );
  }

  if (startMinutes >= endMinutes) {
    throw new AppError(
      'La hora de finalización debe ser posterior a la hora de inicio.',
      400
    );
  }
}
