import { describe, expect, it } from 'vitest';
import { TaskScheduleInstance } from '../types/task';
import {
  addDays,
  calculateDroppedSchedule,
  clampResizedEndMinutes,
  computeDayOverlapLayout,
  formatWeekRangeLabel,
  getMondayOfWeek,
  getWeekDays,
  toIsoDateString,
} from '../utils/calendar';

describe('Cálculos de calendario semanal (lunes-domingo) e intervalos Drag & Drop', () => {
  it('obtiene siempre el lunes como inicio de semana incluso si la fecha es domingo', () => {
    const sunday = new Date(2026, 11, 20);
    const monday = getMondayOfWeek(sunday);
    expect(toIsoDateString(monday)).toBe('2026-12-14');

    const days = getWeekDays(sunday);
    expect(days).toHaveLength(7);
    expect(days[0].fullName).toBe('Lunes');
    expect(days[0].isoDate).toBe('2026-12-14');
    expect(days[5].isWeekend).toBe(true);
    expect(days[6].fullName).toBe('Domingo');
    expect(days[6].isoDate).toBe('2026-12-20');
    expect(days[6].isWeekend).toBe(true);
  });

  it('asigna 1 hora por defecto al arrastrar una tarea pendiente o reutilizable y respeta el límite de 24:00', () => {
    expect(
      calculateDroppedSchedule({
        slotIndex: 18,
        existingStartTime: null,
        existingEndTime: null,
      })
    ).toEqual({
      startTime: '09:00',
      endTime: '10:00',
    });

    expect(
      calculateDroppedSchedule({
        slotIndex: 47,
        existingStartTime: null,
        existingEndTime: null,
      })
    ).toEqual({
      startTime: '23:30',
      endTime: '24:00',
    });
  });

  it('conserva la duración al mover una programación y evita salir de 00:00–24:00', () => {
    expect(
      calculateDroppedSchedule({
        slotIndex: 46,
        existingStartTime: '10:00',
        existingEndTime: '12:00',
      })
    ).toEqual({
      startTime: '22:00',
      endTime: '24:00',
    });

    expect(
      calculateDroppedSchedule({
        slotIndex: 1,
        existingStartTime: '10:00',
        existingEndTime: '11:30',
        grabOffsetSlots: 2,
      })
    ).toEqual({
      startTime: '00:00',
      endTime: '01:30',
    });
  });

  it('ajusta el redimensionado de duración a múltiplos de 30 min entre [inicio + 30m, 24:00]', () => {
    expect(clampResizedEndMinutes(540, 545)).toBe(570);
    expect(clampResizedEndMinutes(540, 614)).toBe(600);
    expect(clampResizedEndMinutes(540, 616)).toBe(630);
    expect(clampResizedEndMinutes(1320, 1500)).toBe(1440);
  });

  it('distribuye en columnas paralelas las programaciones solapadas (incluyendo instancias de una misma tarea reutilizable)', () => {
    const sampleSchedules: TaskScheduleInstance[] = [
      {
        id: 's1',
        taskId: 'reusable-1',
        title: 'Trabajar',
        description: null,
        taskType: 'reusable',
        status: 'pending',
        createdAt: '2026-12-14T10:00:00Z',
        scheduledDate: '2026-12-14',
        startTime: '09:00',
        endTime: '10:30',
      },
      {
        id: 's2',
        taskId: 'reusable-1',
        title: 'Trabajar',
        description: null,
        taskType: 'reusable',
        status: 'completed',
        createdAt: '2026-12-14T10:00:00Z',
        scheduledDate: '2026-12-14',
        startTime: '10:00',
        endTime: '11:00',
      },
      {
        id: 's3',
        taskId: 'single-2',
        title: 'C',
        description: null,
        taskType: 'single',
        status: 'pending',
        createdAt: '2026-12-14T10:00:00Z',
        scheduledDate: '2026-12-14',
        startTime: '11:00',
        endTime: '12:00',
      },
    ];

    const layout = computeDayOverlapLayout(sampleSchedules);
    const a = layout.find((i) => i.schedule.id === 's1')!;
    const b = layout.find((i) => i.schedule.id === 's2')!;
    const c = layout.find((i) => i.schedule.id === 's3')!;

    expect(a.totalColumns).toBe(2);
    expect(b.totalColumns).toBe(2);
    expect(a.column).not.toBe(b.column);
    expect(c.totalColumns).toBe(1);
    expect(c.column).toBe(0);
  });

  it('formatea correctamente rangos semanales dentro del mismo mes, entre meses y entre años', () => {
    const sameMonth = getWeekDays(new Date(2026, 11, 21));
    expect(formatWeekRangeLabel(sameMonth)).toBe('21 – 27 dic 2026');

    const crossYear = getWeekDays(addDays(new Date(2026, 11, 21), 7));
    expect(formatWeekRangeLabel(crossYear)).toBe('28 dic 2026 – 3 ene 2027');

    const nextJan = getWeekDays(addDays(new Date(2026, 11, 21), 14));
    expect(formatWeekRangeLabel(nextJan)).toBe('4 – 10 ene 2027');

    const crossMonth = getWeekDays(new Date(2027, 2, 29));
    expect(formatWeekRangeLabel(crossMonth)).toBe('29 mar – 4 abr 2027');
  });
});
