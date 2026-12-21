export interface SoftTaskColorScheme {
  bg: string;
  bgSolid: string;
  border: string;
  accentBar: string;
  title: string;
  meta: string;
  dot: string;
  badge: string;
  ring: string;
}

const SOFT_PALETTE: SoftTaskColorScheme[] = [
  {
    bg: 'bg-indigo-50/95 hover:bg-indigo-50',
    bgSolid: 'bg-indigo-50',
    border: 'border-indigo-200/80',
    accentBar: 'bg-indigo-500',
    title: 'text-indigo-950',
    meta: 'text-indigo-600/90',
    dot: 'bg-indigo-500',
    badge: 'bg-indigo-100/80 text-indigo-700',
    ring: 'hover:ring-indigo-200/80',
  },
  {
    bg: 'bg-sky-50/95 hover:bg-sky-50',
    bgSolid: 'bg-sky-50',
    border: 'border-sky-200/80',
    accentBar: 'bg-sky-500',
    title: 'text-sky-950',
    meta: 'text-sky-700/90',
    dot: 'bg-sky-500',
    badge: 'bg-sky-100/80 text-sky-700',
    ring: 'hover:ring-sky-200/80',
  },
  {
    bg: 'bg-teal-50/95 hover:bg-teal-50',
    bgSolid: 'bg-teal-50',
    border: 'border-teal-200/80',
    accentBar: 'bg-teal-500',
    title: 'text-teal-950',
    meta: 'text-teal-700/90',
    dot: 'bg-teal-500',
    badge: 'bg-teal-100/80 text-teal-700',
    ring: 'hover:ring-teal-200/80',
  },
  {
    bg: 'bg-violet-50/95 hover:bg-violet-50',
    bgSolid: 'bg-violet-50',
    border: 'border-violet-200/80',
    accentBar: 'bg-violet-500',
    title: 'text-violet-950',
    meta: 'text-violet-700/90',
    dot: 'bg-violet-500',
    badge: 'bg-violet-100/80 text-violet-700',
    ring: 'hover:ring-violet-200/80',
  },
  {
    bg: 'bg-amber-50/95 hover:bg-amber-50',
    bgSolid: 'bg-amber-50',
    border: 'border-amber-200/80',
    accentBar: 'bg-amber-500',
    title: 'text-amber-950',
    meta: 'text-amber-700/90',
    dot: 'bg-amber-500',
    badge: 'bg-amber-100/80 text-amber-800',
    ring: 'hover:ring-amber-200/80',
  },
  {
    bg: 'bg-rose-50/95 hover:bg-rose-50',
    bgSolid: 'bg-rose-50',
    border: 'border-rose-200/80',
    accentBar: 'bg-rose-500',
    title: 'text-rose-950',
    meta: 'text-rose-700/90',
    dot: 'bg-rose-500',
    badge: 'bg-rose-100/80 text-rose-700',
    ring: 'hover:ring-rose-200/80',
  },
];

const COMPLETED_SCHEME: SoftTaskColorScheme = {
  bg: 'bg-slate-100/90 hover:bg-slate-100',
  bgSolid: 'bg-slate-100',
  border: 'border-slate-200/90',
  accentBar: 'bg-emerald-500/80',
  title: 'text-slate-500 line-through decoration-slate-400/80',
  meta: 'text-slate-400',
  dot: 'bg-emerald-500',
  badge: 'bg-emerald-50 text-emerald-700',
  ring: 'hover:ring-slate-200',
};

export function getTaskColorScheme(
  taskId: string,
  isCompleted: boolean
): SoftTaskColorScheme {
  if (isCompleted) {
    return COMPLETED_SCHEME;
  }

  let hash = 0;
  for (let i = 0; i < taskId.length; i += 1) {
    hash = (hash * 31 + taskId.charCodeAt(i)) >>> 0;
  }

  return SOFT_PALETTE[hash % SOFT_PALETTE.length];
}
