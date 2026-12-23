import { describe, expect, it } from 'vitest';
import { Task, TaskScheduleInstance } from '../types/task';
import {
  addDays,
  calculateDroppedSchedule,
  clampResizedEndMinutes,
  computeDayOverlapLayout,
  computeWeeklyProgress,
  formatWeekRangeLabel,
  getMondayOfWeek,
  getWeekDays,
  isDateInPast,
  toIsoDateString,
} from '../utils/calendar';
import {
  getSolidTaskColor,
  pickNextTaskColor,
  TASK_COLOR_PALETTE,
} from '../utils/taskColors';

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
        color: '#4F46E5',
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
        color: '#4F46E5',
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
        color: '#059669',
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

  it('calcula progreso semanal solo para la semana visible y devuelve mensajes motivacionales correctos', () => {
    const weekDays = getWeekDays(new Date(2026, 11, 21)); // 21..27 dic 2026
    const makeSchedule = (
      id: string,
      scheduledDate: string,
      status: 'pending' | 'completed'
    ): TaskScheduleInstance => ({
      id,
      taskId: 't1',
      title: 'Tarea',
      description: null,
      taskType: 'single',
      color: '#4F46E5',
      scheduledDate,
      startTime: '09:00',
      endTime: '10:00',
      status,
      createdAt: '2026-12-21T10:00:00Z',
    });

    // 0 de 0 (ignora tareas de otra semana)
    const empty = computeWeeklyProgress(
      [makeSchedule('other', '2026-12-14', 'completed')],
      weekDays
    );
    expect(empty.total).toBe(0);
    expect(empty.completed).toBe(0);
    expect(empty.percentage).toBe(0);
    expect(empty.isComplete).toBe(false);
    expect(empty.message).toMatch(/TAREAS DISPONIBLES/i);

    // 0%
    const zero = computeWeeklyProgress(
      [
        makeSchedule('1', '2026-12-21', 'pending'),
        makeSchedule('2', '2026-12-22', 'pending'),
        makeSchedule('3', '2026-12-23', 'pending'),
      ],
      weekDays
    );
    expect(zero.percentage).toBe(0);
    expect(zero.message).toBe(
      '¡Hoy es un gran día para empezar! Completa tu primera tarea.'
    );

    // 1% - 49% (1 de 3 = 33%)
    const low = computeWeeklyProgress(
      [
        makeSchedule('1', '2026-12-21', 'completed'),
        makeSchedule('2', '2026-12-22', 'pending'),
        makeSchedule('3', '2026-12-23', 'pending'),
      ],
      weekDays
    );
    expect(low.percentage).toBe(33);
    expect(low.message).toBe(
      '¡Buen comienzo! Ya diste el primer paso, sigue así.'
    );

    // 50% - 99% (2 de 3 = 67%)
    const mid = computeWeeklyProgress(
      [
        makeSchedule('1', '2026-12-21', 'completed'),
        makeSchedule('2', '2026-12-22', 'completed'),
        makeSchedule('3', '2026-12-23', 'pending'),
      ],
      weekDays
    );
    expect(mid.percentage).toBe(67);
    expect(mid.message).toBe(
      '¡Vas muy bien! Cada tarea completada te acerca a tu meta.'
    );

    // 100% (3 de 3)
    const full = computeWeeklyProgress(
      [
        makeSchedule('1', '2026-12-21', 'completed'),
        makeSchedule('2', '2026-12-22', 'completed'),
        makeSchedule('3', '2026-12-23', 'completed'),
      ],
      weekDays
    );
    expect(full.percentage).toBe(100);
    expect(full.isComplete).toBe(true);
    expect(full.message).toBe(
      '¡Felicidades! Completaste todas tus tareas de la semana. ¡Sigue con ese ritmo!'
    );
  });

  it('marca correctamente isToday e isPast según la fecha real (nunca por índice de columna)', () => {
    const today = new Date(2026, 11, 23); // Miércoles 23 dic 2026

    // Semana actual (21..27 dic 2026): Lun/Mar pasados, Mié hoy, Jue..Dom futuros
    const currentWeek = getWeekDays(new Date(2026, 11, 21), today);
    expect(currentWeek.map((d) => d.isPast)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(currentWeek.map((d) => d.isToday)).toEqual([
      false,
      false,
      true,
      false,
      false,
      false,
      false,
    ]);

    // Semana pasada (14..20 dic 2026): todos cerrados, ninguno es hoy
    const pastWeek = getWeekDays(new Date(2026, 11, 14), today);
    expect(pastWeek.every((d) => d.isPast)).toBe(true);
    expect(pastWeek.some((d) => d.isToday)).toBe(false);

    // Semana futura (28 dic 2026..3 ene 2027): ninguno cerrado, ninguno es hoy
    const futureWeek = getWeekDays(new Date(2026, 11, 28), today);
    expect(futureWeek.some((d) => d.isPast)).toBe(false);
    expect(futureWeek.some((d) => d.isToday)).toBe(false);

    expect(isDateInPast('2026-12-22', today)).toBe(true);
    expect(isDateInPast('2026-12-23', today)).toBe(false);
    expect(isDateInPast('2026-12-24', today)).toBe(false);
  });

  it('asigna colores sólidos hexadecimales distintos automáticamente y sin transparencia', () => {
    const makeTask = (id: string, color: string): Task => ({
      id,
      title: `Tarea ${id}`,
      description: null,
      taskType: 'single',
      color,
      status: 'pending',
      createdAt: '2026-12-22T10:00:00Z',
      scheduledDate: null,
      startTime: null,
      endTime: null,
      schedules: [],
    });

    const first = pickNextTaskColor([]);
    expect(first).toBe(TASK_COLOR_PALETTE[0].bg);

    const second = pickNextTaskColor([makeTask('1', first)]);
    expect(second).not.toBe(first);
    expect(second).toMatch(/^#[0-9A-Fa-f]{6}$/);

    const resolvedActive = getSolidTaskColor('#059669', '1', false);
    expect(resolvedActive.backgroundColor).toBe('#059669');
    expect(resolvedActive.textColor).toBe('#FFFFFF');

    const resolvedCompleted = getSolidTaskColor('#059669', '1', true);
    expect(resolvedCompleted.backgroundColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(resolvedCompleted.backgroundColor).not.toBe('#059669');
    expect(resolvedCompleted.textColor).toBe('#FFFFFF');
  });
});
