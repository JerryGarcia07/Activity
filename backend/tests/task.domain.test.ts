import { describe, expect, it } from 'vitest';
import {
  formatMinutesToTime,
  isValidIsoDate,
  parseTimeToMinutes,
  validateScheduleConsistency,
} from '../src/modules/tasks/task.domain';

describe('Lógica de dominio de tareas y horarios', () => {
  it('acepta una tarea sin programar (todos los campos de horario nulos)', () => {
    expect(() =>
      validateScheduleConsistency({
        scheduledDate: null,
        startTime: null,
        endTime: null,
      })
    ).not.toThrow();
  });

  it('acepta horarios válidos en intervalos de 30 minutos incluyendo el límite 24:00', () => {
    expect(() =>
      validateScheduleConsistency({
        scheduledDate: '2026-12-14',
        startTime: '00:00',
        endTime: '00:30',
      })
    ).not.toThrow();

    expect(() =>
      validateScheduleConsistency({
        scheduledDate: '2026-12-18',
        startTime: '23:00',
        endTime: '24:00',
      })
    ).not.toThrow();
  });

  it('rechaza programaciones incompletas', () => {
    expect(() =>
      validateScheduleConsistency({
        scheduledDate: '2026-12-14',
        startTime: '09:00',
        endTime: null,
      })
    ).toThrow(/requieren fecha programada, hora de inicio y hora de finalización/i);
  });

  it('rechaza horarios que no estén en múltiplos de 30 minutos', () => {
    expect(() =>
      validateScheduleConsistency({
        scheduledDate: '2026-12-14',
        startTime: '09:15',
        endTime: '10:00',
      })
    ).toThrow(/intervalos de 30 minutos/i);

    expect(() =>
      validateScheduleConsistency({
        scheduledDate: '2026-12-14',
        startTime: '09:00',
        endTime: '09:45',
      })
    ).toThrow(/intervalos de 30 minutos/i);
  });

  it('rechaza horarios fuera de 00:00 a 24:00 o con fin menor/igual al inicio', () => {
    expect(() =>
      validateScheduleConsistency({
        scheduledDate: '2026-12-14',
        startTime: '24:00',
        endTime: '24:00',
      })
    ).toThrow();

    expect(() =>
      validateScheduleConsistency({
        scheduledDate: '2026-12-14',
        startTime: '14:00',
        endTime: '13:30',
      })
    ).toThrow(/posterior a la hora de inicio/i);

    expect(() => parseTimeToMinutes('24:30')).toThrow();
  });

  it('valida fechas reales del calendario', () => {
    expect(isValidIsoDate('2026-12-17')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
  });

  it('convierte minutos y cadenas HH:MM de forma simétrica', () => {
    expect(parseTimeToMinutes('00:00')).toBe(0);
    expect(parseTimeToMinutes('09:30')).toBe(570);
    expect(parseTimeToMinutes('24:00')).toBe(1440);
    expect(formatMinutesToTime(0)).toBe('00:00');
    expect(formatMinutesToTime(570)).toBe('09:30');
    expect(formatMinutesToTime(1440)).toBe('24:00');
  });
});
