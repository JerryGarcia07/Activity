import { CalendarDays, Loader2 } from 'lucide-react';

interface AuthTransitionScreenProps {
  message: string;
  subtitle?: string;
  isExiting?: boolean;
  isOverlay?: boolean;
}

export function AuthTransitionScreen({
  message,
  subtitle,
  isExiting = false,
  isOverlay = false,
}: AuthTransitionScreenProps) {
  return (
    <div
      data-testid="auth-transition-screen"
      data-exiting={isExiting ? 'true' : undefined}
      role="status"
      aria-live="polite"
      className={`${
        isOverlay ? 'fixed inset-0 z-[80]' : 'h-dvh w-screen'
      } flex flex-col items-center justify-center gap-4 bg-[#F6F7FA] px-4 ${
        isExiting ? 'animate-overlay-exit pointer-events-none' : ''
      }`}
    >
      <div className="relative flex items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute h-16 w-16 rounded-2xl bg-indigo-200/60 animate-ping"
          style={{ animationDuration: '1.8s' }}
        />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25">
          <CalendarDays className="h-6 w-6" />
        </div>
      </div>

      <div className="text-center space-y-1">
        <p className="text-base font-bold tracking-tight text-slate-900">
          Planifica
        </p>
        <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
          <span>{message}</span>
        </div>
        {subtitle && (
          <p className="text-[11px] text-slate-400">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
