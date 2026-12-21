import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { ToastMessage } from '../../hooks/useTasks';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[70] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] sm:w-full pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`animate-slide-up pointer-events-auto flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 shadow-float backdrop-blur-md ${
            toast.type === 'success'
              ? 'bg-white/95 border-emerald-200/80 text-slate-800'
              : 'bg-rose-50/95 border-rose-200 text-rose-900'
          }`}
        >
          {toast.type === 'success' ? (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
          ) : (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <AlertCircle className="w-3.5 h-3.5" />
            </span>
          )}
          <span className="text-xs font-medium flex-1 leading-snug">
            {toast.text}
          </span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100"
            aria-label="Cerrar notificación"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
