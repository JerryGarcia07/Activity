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
          className={`animate-slide-up pointer-events-auto flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 shadow-warmCard backdrop-blur-md ${
            toast.type === 'success'
              ? 'bg-espresso text-white border-white/10'
              : 'bg-rose-50/95 border-rose-200 text-rose-900'
          }`}
        >
          {toast.type === 'success' ? (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emeraldDone text-white">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
          ) : (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <AlertCircle className="w-3.5 h-3.5" />
            </span>
          )}
          <span className="text-xs font-semibold flex-1 leading-snug">
            {toast.text}
          </span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className={`p-1 rounded-lg ${
              toast.type === 'success'
                ? 'text-white/60 hover:text-white hover:bg-white/10'
                : 'text-rose-400 hover:text-rose-700 hover:bg-rose-100'
            }`}
            aria-label="Cerrar notificación"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
