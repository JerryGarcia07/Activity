import { Task } from '../types/task';

export interface SolidTaskPaletteEntry {
  name: string;
  bg: string;
  border: string;
  accent: string;
  completedBg: string;
  completedBorder: string;
  completedAccent: string;
  pastBg: string;
  pastBorder: string;
}

/**
 * Paleta fija de 8 colores sólidos vivos (100% opacos, sin transparencia ni pastel).
 */
export const TASK_COLOR_PALETTE: readonly SolidTaskPaletteEntry[] = [
  {
    name: 'Índigo',
    bg: '#4F46E5',
    border: '#3730A3',
    accent: '#312E81',
    completedBg: '#3D3B72',
    completedBorder: '#2E2C59',
    completedAccent: '#10B981',
    pastBg: '#5C5B8A',
    pastBorder: '#47466E',
  },
  {
    name: 'Esmeralda',
    bg: '#059669',
    border: '#047857',
    accent: '#065F46',
    completedBg: '#276351',
    completedBorder: '#1C4B3D',
    completedAccent: '#10B981',
    pastBg: '#467D6C',
    pastBorder: '#356254',
  },
  {
    name: 'Ámbar',
    bg: '#D97706',
    border: '#B45309',
    accent: '#92400E',
    completedBg: '#7A5423',
    completedBorder: '#5E401A',
    completedAccent: '#10B981',
    pastBg: '#996F3C',
    pastBorder: '#7C582D',
  },
  {
    name: 'Rosa',
    bg: '#DB2777',
    border: '#BE185D',
    accent: '#9D174D',
    completedBg: '#7C3254',
    completedBorder: '#602540',
    completedAccent: '#10B981',
    pastBg: '#9C5274',
    pastBorder: '#7D3F5C',
  },
  {
    name: 'Cian',
    bg: '#0891B2',
    border: '#0E7490',
    accent: '#155E75',
    completedBg: '#285F6E',
    completedBorder: '#1D4954',
    completedAccent: '#10B981',
    pastBg: '#4A7F8D',
    pastBorder: '#386470',
  },
  {
    name: 'Violeta',
    bg: '#7C3AED',
    border: '#6D28D9',
    accent: '#5B21B6',
    completedBg: '#523880',
    completedBorder: '#3E2A63',
    completedAccent: '#10B981',
    pastBg: '#715A99',
    pastBorder: '#59467A',
  },
  {
    name: 'Coral',
    bg: '#EA580C',
    border: '#C2410C',
    accent: '#9A3412',
    completedBg: '#854423',
    completedBorder: '#663319',
    completedAccent: '#10B981',
    pastBg: '#A66443',
    pastBorder: '#874F33',
  },
  {
    name: 'Azul',
    bg: '#2563EB',
    border: '#1D4ED8',
    accent: '#1E40AF',
    completedBg: '#2F4A85',
    completedBorder: '#233866',
    completedAccent: '#10B981',
    pastBg: '#526EA6',
    pastBorder: '#3F5685',
  },
];

const PALETTE_BY_HEX = new Map<string, SolidTaskPaletteEntry>(
  TASK_COLOR_PALETTE.map((entry) => [entry.bg.toUpperCase(), entry])
);

export interface ResolvedSolidTaskColor {
  backgroundColor: string;
  borderColor: string;
  accentColor: string;
  textColor: string;
  metaTextColor: string;
  dotColor: string;
}

function getEntryForColorOrId(
  color: string | null | undefined,
  taskId: string
): SolidTaskPaletteEntry {
  if (color) {
    const found = PALETTE_BY_HEX.get(color.toUpperCase());
    if (found) return found;
  }

  let hash = 0;
  for (let i = 0; i < taskId.length; i += 1) {
    hash = (hash * 31 + taskId.charCodeAt(i)) >>> 0;
  }
  return TASK_COLOR_PALETTE[hash % TASK_COLOR_PALETTE.length];
}

/**
 * Devuelve colores 100% sólidos y opacos con texto blanco de alto contraste (#FFFFFF).
 */
export function getSolidTaskColor(
  color: string | null | undefined,
  taskId: string,
  isCompleted: boolean,
  isPastDay = false
): ResolvedSolidTaskColor {
  const entry = getEntryForColorOrId(color, taskId);

  if (isCompleted) {
    return {
      backgroundColor: entry.completedBg,
      borderColor: entry.completedBorder,
      accentColor: entry.completedAccent,
      textColor: '#FFFFFF',
      metaTextColor: '#E2E8F0',
      dotColor: '#10B981',
    };
  }

  if (isPastDay) {
    return {
      backgroundColor: entry.pastBg,
      borderColor: entry.pastBorder,
      accentColor: entry.accent,
      textColor: '#FFFFFF',
      metaTextColor: '#F1F5F9',
      dotColor: entry.pastBg,
    };
  }

  return {
    backgroundColor: entry.bg,
    borderColor: entry.border,
    accentColor: entry.accent,
    textColor: '#FFFFFF',
    metaTextColor: '#F8FAFC',
    dotColor: entry.bg,
  };
}

/**
 * Selecciona automáticamente el siguiente color disponible de la paleta evitando
 * repetir colores ya usados en el mismo día o en las tareas más recientes.
 */
export function pickNextTaskColor(
  existingTasks: Task[],
  scheduledDate?: string | null
): string {
  const usedSameDay = new Set<string>();
  const usageCounts = new Map<string, number>();

  for (const entry of TASK_COLOR_PALETTE) {
    usageCounts.set(entry.bg.toUpperCase(), 0);
  }

  for (const task of existingTasks) {
    const hex = (task.color || '').toUpperCase();
    if (usageCounts.has(hex)) {
      usageCounts.set(hex, (usageCounts.get(hex) ?? 0) + 1);
    }
    if (
      scheduledDate &&
      task.schedules.some((s) => s.scheduledDate === scheduledDate)
    ) {
      usedSameDay.add(hex);
    }
  }

  const recentUsed = new Set(
    existingTasks
      .slice(0, TASK_COLOR_PALETTE.length - 1)
      .map((t) => (t.color || '').toUpperCase())
  );

  // 1. Color que no se haya usado ni en ese día ni en las tareas más recientes
  const unusedBoth = TASK_COLOR_PALETTE.find(
    (entry) =>
      !usedSameDay.has(entry.bg.toUpperCase()) &&
      !recentUsed.has(entry.bg.toUpperCase())
  );
  if (unusedBoth) return unusedBoth.bg;

  // 2. Color que no se haya usado en ese día específico
  const unusedSameDay = TASK_COLOR_PALETTE.find(
    (entry) => !usedSameDay.has(entry.bg.toUpperCase())
  );
  if (unusedSameDay) return unusedSameDay.bg;

  // 3. Round-robin por menor frecuencia total de uso
  let best = TASK_COLOR_PALETTE[0].bg;
  let minCount = Number.POSITIVE_INFINITY;
  for (const entry of TASK_COLOR_PALETTE) {
    const count = usageCounts.get(entry.bg.toUpperCase()) ?? 0;
    if (count < minCount) {
      minCount = count;
      best = entry.bg;
    }
  }
  return best;
}
