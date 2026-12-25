import { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarPlus, Trophy } from 'lucide-react';
import { TaskScheduleInstance } from '../../types/task';
import { computeWeeklyProgress, WeekDayInfo } from '../../utils/calendar';

interface WeeklyProgressBarProps {
  weekDays: WeekDayInfo[];
  schedules: TaskScheduleInstance[];
}

const CONFETTI_PIECES = [
  { left: '8%', color: 'bg-solar', tx: '-18px', ty: '-36px', rot: '160deg', delay: '0ms' },
  { left: '16%', color: 'bg-pinkPop', tx: '14px', ty: '-44px', rot: '-140deg', delay: '60ms' },
  { left: '26%', color: 'bg-apricot', tx: '-12px', ty: '-38px', rot: '220deg', delay: '110ms' },
  { left: '36%', color: 'bg-emerald-500', tx: '20px', ty: '-46px', rot: '-200deg', delay: '40ms' },
  { left: '46%', color: 'bg-solar', tx: '-8px', ty: '-42px', rot: '150deg', delay: '90ms' },
  { left: '56%', color: 'bg-pinkPop', tx: '16px', ty: '-38px', rot: '-180deg', delay: '20ms' },
  { left: '66%', color: 'bg-apricot', tx: '-14px', ty: '-46px', rot: '210deg', delay: '80ms' },
  { left: '76%', color: 'bg-emerald-400', tx: '18px', ty: '-40px', rot: '-150deg', delay: '50ms' },
  { left: '85%', color: 'bg-solar', tx: '-16px', ty: '-36px', rot: '190deg', delay: '100ms' },
  { left: '92%', color: 'bg-pinkPop', tx: '10px', ty: '-42px', rot: '-170deg', delay: '30ms' },
] as const;

export function WeeklyProgressBar({
  weekDays,
  schedules,
}: WeeklyProgressBarProps) {
  const progress = useMemo(
    () => computeWeeklyProgress(schedules, weekDays),
    [schedules, weekDays]
  );

  const weekKey = weekDays[0]?.isoDate ?? '';
  const prevStateRef = useRef<{ weekKey: string; isComplete: boolean }>({
    weekKey,
    isComplete: progress.isComplete,
  });
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    const prev = prevStateRef.current;
    if (
      prev.weekKey === weekKey &&
      !prev.isComplete &&
      progress.isComplete &&
      progress.total > 0
    ) {
      setShowConfetti(true);
      const timer = window.setTimeout(() => setShowConfetti(false), 1700);
      prevStateRef.current = { weekKey, isComplete: progress.isComplete };
      return () => window.clearTimeout(timer);
    }

    prevStateRef.current = { weekKey, isComplete: progress.isComplete };
    if (prev.weekKey !== weekKey || !progress.isComplete) {
      setShowConfetti(false);
    }
  }, [weekKey, progress.isComplete, progress.total]);

  const isEmpty = progress.total === 0;
  const isComplete = progress.isComplete;

  return (
    <div
      data-testid="weekly-progress-card"
      className="shrink-0 bg-cream px-3 sm:px-5 lg:px-6 py-2.5"
    >
      <div
        data-tour="progress-bar"
        className={`relative overflow-hidden rounded-2xl border px-4 py-3 shadow-softPanel transition-colors duration-500 ${
          isComplete
            ? 'bg-emerald-50 border-emerald-200'
            : 'bg-white border-sand'
        }`}
      >
        {/* Efecto ligero de confeti al alcanzar el 100% */}
        {showConfetti && (
          <div
            aria-hidden="true"
            data-testid="weekly-progress-confetti"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            {CONFETTI_PIECES.map((piece, idx) => (
              <span
                key={idx}
                style={
                  {
                    left: piece.left,
                    bottom: '6px',
                    animationDelay: piece.delay,
                    '--tx': piece.tx,
                    '--ty': piece.ty,
                    '--rot': piece.rot,
                  } as CSSProperties
                }
                className={`animate-confetti-pop absolute h-2 w-1.5 rounded-[2px] ${piece.color}`}
              />
            ))}
          </div>
        )}

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {isComplete ? (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emeraldDone text-white shadow-sm">
                <Trophy className="h-3.5 w-3.5" />
              </span>
            ) : (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-peachTint text-solar">
                <CalendarPlus className="h-3.5 w-3.5" />
              </span>
            )}

            <p
              data-testid="weekly-progress-summary"
              className={`text-xs sm:text-[13px] font-bold truncate ${
                isComplete ? 'text-emerald-900' : 'text-espresso'
              }`}
            >
              Progreso semanal:{' '}
              <span className="tabular-nums">
                {progress.completed} de {progress.total}
              </span>{' '}
              tareas completadas
            </p>
          </div>

          <span
            data-testid="weekly-progress-percentage"
            className={`text-sm font-extrabold tabular-nums shrink-0 transition-colors duration-500 ${
              isComplete
                ? 'text-emeraldDone'
                : isEmpty
                  ? 'text-solar'
                  : 'text-solar'
            }`}
          >
            {progress.percentage}%
          </span>
        </div>

        {/* Barra de progreso animada */}
        <div
          className={`relative z-10 mt-2.5 h-2.5 w-full overflow-hidden rounded-full ${
            isComplete ? 'bg-emerald-200/70' : 'bg-creamTrack'
          }`}
          role="progressbar"
          aria-valuenow={progress.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progreso semanal de tareas completadas"
        >
          <div
            data-testid="weekly-progress-fill"
            style={{ width: `${progress.percentage}%` }}
            className={`h-full rounded-full transition-all duration-500 ease-out ${
              isComplete
                ? 'bg-emeraldDone'
                : 'bg-gradient-to-r from-solar to-pinkPop'
            }`}
          />
        </div>

        <p
          data-testid="weekly-progress-message"
          className={`relative z-10 mt-1.5 text-[11px] leading-snug ${
            isComplete
              ? 'font-bold text-emerald-700'
              : isEmpty
                ? 'font-medium text-muted'
                : 'font-semibold text-taupe'
          }`}
        >
          {progress.message}
        </p>
      </div>
    </div>
  );
}
