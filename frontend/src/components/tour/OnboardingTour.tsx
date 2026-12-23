import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Sparkles, X } from 'lucide-react';

interface TourStep {
  target: string;
  title: string;
  description: string;
  preferredPlacement: 'bottom' | 'left' | 'right' | 'top';
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    target: 'new-task-btn',
    title: '+ Nueva tarea',
    description:
      'Crea tus tareas aquí. Cada nueva tarea recibe automáticamente un color sólido diferente para identificarla rápido.',
    preferredPlacement: 'bottom',
  },
  {
    target: 'available-tasks',
    title: 'TAREAS DISPONIBLES',
    description:
      'Arrastra cualquier tarea única o reutilizable desde aquí y suéltala en el día y hora que prefieras.',
    preferredPlacement: 'left',
  },
  {
    target: 'today-column',
    title: 'Tu día actual (HOY)',
    description:
      'Aquí ves el día de hoy resaltado. Los días pasados aparecen en plomo oscuro y están bloqueados para mantener tu historial intacto.',
    preferredPlacement: 'right',
  },
  {
    target: 'progress-bar',
    title: 'Barra de progreso semanal',
    description:
      'Cada vez que marques una tarea como completada, tu barra avanza con mensajes motivacionales hasta felicitarte al 100%.',
    preferredPlacement: 'bottom',
  },
  {
    target: 'week-nav',
    title: 'Navegación semanal',
    description:
      'Navega fácilmente entre semanas anteriores y futuras para planificar con anticipación.',
    preferredPlacement: 'bottom',
  },
];

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface OnboardingTourProps {
  isOpen: boolean;
  onComplete: () => void;
}

const PADDING = 6;
const TOOLTIP_MARGIN = 14;
const VIEWPORT_EDGE = 12;

function isElementVisible(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function findVisibleTarget(selector: string): HTMLElement | null {
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>(`[data-tour="${selector}"]`)
  );
  return nodes.find(isElementVisible) ?? null;
}

function computeClampedRect(el: HTMLElement): SpotlightRect {
  const raw = el.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // Para columnas altas (como today-column), recortar al área visible del contenedor de scroll
  let top = raw.top;
  let bottom = raw.bottom;
  let left = raw.left;
  let right = raw.right;

  if (el.dataset.tour === 'today-column') {
    const headerEl = document.querySelector<HTMLElement>(
      '[data-today="true"][data-testid^="day-header-"]'
    );
    const scrollEl = document.querySelector<HTMLElement>(
      '[data-testid="weekly-calendar-scroll"]'
    );
    if (headerEl) {
      top = Math.min(top, headerEl.getBoundingClientRect().top);
    }
    if (scrollEl) {
      const sRect = scrollEl.getBoundingClientRect();
      bottom = Math.min(bottom, sRect.bottom);
    }
  }

  top = Math.max(4, top - PADDING);
  left = Math.max(4, left - PADDING);
  right = Math.min(vw - 4, right + PADDING);
  bottom = Math.min(vh - 4, bottom + PADDING);

  return {
    top,
    left,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  };
}

function computeTooltipPosition(
  spotlight: SpotlightRect | null,
  preferred: TourStep['preferredPlacement']
): { top: number; left: number; width: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(340, vw - VIEWPORT_EDGE * 2);
  const estimatedHeight = 205;

  if (!spotlight || spotlight.width === 0 || spotlight.height === 0) {
    return {
      top: Math.max(VIEWPORT_EDGE, (vh - estimatedHeight) / 2),
      left: Math.max(VIEWPORT_EDGE, (vw - width) / 2),
      width,
    };
  }

  const fitsBottom =
    spotlight.top + spotlight.height + TOOLTIP_MARGIN + estimatedHeight <=
    vh - VIEWPORT_EDGE;
  const fitsTop =
    spotlight.top - TOOLTIP_MARGIN - estimatedHeight >= VIEWPORT_EDGE;
  const fitsLeft = spotlight.left - TOOLTIP_MARGIN - width >= VIEWPORT_EDGE;
  const fitsRight =
    spotlight.left + spotlight.width + TOOLTIP_MARGIN + width <=
    vw - VIEWPORT_EDGE;

  const order: TourStep['preferredPlacement'][] = [
    preferred,
    'bottom',
    'top',
    'left',
    'right',
  ];

  let chosen: TourStep['preferredPlacement'] | null = null;
  for (const placement of order) {
    if (placement === 'bottom' && fitsBottom) {
      chosen = 'bottom';
      break;
    }
    if (placement === 'top' && fitsTop) {
      chosen = 'top';
      break;
    }
    if (placement === 'left' && fitsLeft) {
      chosen = 'left';
      break;
    }
    if (placement === 'right' && fitsRight) {
      chosen = 'right';
      break;
    }
  }

  const clampLeft = (x: number) =>
    Math.max(VIEWPORT_EDGE, Math.min(vw - width - VIEWPORT_EDGE, x));
  const clampTop = (y: number) =>
    Math.max(VIEWPORT_EDGE, Math.min(vh - estimatedHeight - VIEWPORT_EDGE, y));

  if (chosen === 'left') {
    return {
      left: clampLeft(spotlight.left - width - TOOLTIP_MARGIN),
      top: clampTop(spotlight.top + 24),
      width,
    };
  }

  if (chosen === 'right') {
    return {
      left: clampLeft(spotlight.left + spotlight.width + TOOLTIP_MARGIN),
      top: clampTop(spotlight.top + 24),
      width,
    };
  }

  if (chosen === 'top') {
    return {
      left: clampLeft(spotlight.left + spotlight.width / 2 - width / 2),
      top: clampTop(spotlight.top - estimatedHeight - TOOLTIP_MARGIN),
      width,
    };
  }

  if (chosen === 'bottom') {
    return {
      left: clampLeft(spotlight.left + spotlight.width / 2 - width / 2),
      top: clampTop(spotlight.top + spotlight.height + TOOLTIP_MARGIN),
      width,
    };
  }

  // Respaldo seguro en pantallas muy compactas
  return {
    left: clampLeft((vw - width) / 2),
    top: clampTop(vh - estimatedHeight - VIEWPORT_EDGE),
    width,
  };
}

export function OnboardingTour({ isOpen, onComplete }: OnboardingTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(
    null
  );

  const currentStep = TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  const measureTarget = useCallback(() => {
    const el = findVisibleTarget(currentStep.target);
    if (!el) {
      setSpotlightRect(null);
      return;
    }
    setSpotlightRect(computeClampedRect(el));
  }, [currentStep.target]);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const el = findVisibleTarget(currentStep.target);
    if (el) {
      // Para la columna del día actual, desplazar horizontalmente si es móvil
      el.scrollIntoView({
        behavior: 'smooth',
        block: currentStep.target === 'today-column' ? 'nearest' : 'center',
        inline: 'nearest',
      });
    }

    measureTarget();
    const afterScrollTimer = window.setTimeout(measureTarget, 220);

    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);

    return () => {
      window.clearTimeout(afterScrollTimer);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [isOpen, currentStep.target, measureTarget]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onComplete();
      } else if (e.key === 'ArrowRight') {
        if (isLast) onComplete();
        else setStepIndex((prev) => Math.min(TOUR_STEPS.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isFirst, isLast, onComplete]);

  if (!isOpen) return null;

  const tooltipPos = computeTooltipPosition(
    spotlightRect,
    currentStep.preferredPlacement
  );

  return (
    <div
      data-testid="onboarding-tour"
      className="fixed inset-0 z-[90] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Tutorial guiado: paso ${stepIndex + 1} de ${TOUR_STEPS.length}`}
    >
      {/* Capa bloqueadora invisible + recorte spotlight brillante */}
      <div
        className="fixed inset-0 bg-transparent"
        onClick={onComplete}
        aria-hidden="true"
      />

      {spotlightRect ? (
        <div
          aria-hidden="true"
          data-testid="tour-spotlight"
          style={{
            top: `${spotlightRect.top}px`,
            left: `${spotlightRect.left}px`,
            width: `${spotlightRect.width}px`,
            height: `${spotlightRect.height}px`,
            boxShadow:
              '0 0 0 9999px rgba(15, 23, 42, 0.56), 0 0 0 2px #4F46E5, 0 0 20px 2px rgba(79, 70, 229, 0.45)',
          }}
          className="pointer-events-none fixed rounded-2xl transition-all duration-300 ease-out"
        />
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-slate-900/55"
        />
      )}

      {/* Tarjeta flotante del paso */}
      <div
        data-testid="tour-tooltip"
        style={{
          top: `${tooltipPos.top}px`,
          left: `${tooltipPos.left}px`,
          width: `${tooltipPos.width}px`,
        }}
        className="fixed z-10 rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-float transition-all duration-300 ease-out"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span
              data-testid="tour-step-indicator"
              className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 tabular-nums"
            >
              Paso {stepIndex + 1} de {TOUR_STEPS.length}
            </span>
          </div>

          <button
            type="button"
            onClick={onComplete}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Cerrar tutorial"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3
          data-testid="tour-step-title"
          className="mt-2.5 text-[15px] font-bold text-slate-900 tracking-tight"
        >
          {currentStep.title}
        </h3>
        <p className="mt-1 text-xs text-slate-600 leading-relaxed">
          {currentStep.description}
        </p>

        {/* Indicador visual de progreso de pasos */}
        <div className="mt-3.5 flex items-center gap-1.5" aria-hidden="true">
          {TOUR_STEPS.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === stepIndex
                  ? 'w-6 bg-indigo-600'
                  : idx < stepIndex
                    ? 'w-2 bg-indigo-300'
                    : 'w-2 bg-slate-200'
              }`}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            data-testid="tour-skip"
            onClick={onComplete}
            className="text-[11.5px] font-semibold text-slate-400 hover:text-slate-700"
          >
            Omitir tutorial
          </button>

          <div className="flex items-center gap-1.5">
            {!isFirst && (
              <button
                type="button"
                data-testid="tour-prev"
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Anterior
              </button>
            )}

            <button
              type="button"
              data-testid="tour-next"
              onClick={() => {
                if (isLast) {
                  onComplete();
                } else {
                  setStepIndex((prev) =>
                    Math.min(TOUR_STEPS.length - 1, prev + 1)
                  );
                }
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-700"
            >
              {isLast ? '¡Empezar!' : 'Siguiente'}
              {!isLast && <ArrowRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
