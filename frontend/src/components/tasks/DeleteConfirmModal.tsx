import { AlertTriangle, Repeat2 } from 'lucide-react';
import { Task, TaskScheduleInstance } from '../../types/task';
import { formatReadableDate } from '../../utils/calendar';

export type DeleteTarget =
  | { kind: 'task'; task: Task }
  | { kind: 'schedule'; schedule: TaskScheduleInstance };

interface DeleteConfirmModalProps {
  target: DeleteTarget | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: (target: DeleteTarget) => void;
}

export function DeleteConfirmModal({
  target,
  isDeleting,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!target) return null;

  const isReusableTask =
    target.kind === 'task' && target.task.taskType === 'reusable';
  const scheduleCount =
    target.kind === 'task' ? target.task.schedules.length : 0;
  const isReusableInstance =
    target.kind === 'schedule' && target.schedule.taskType === 'reusable';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        onClick={onCancel}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        className="relative z-10 w-full max-w-md rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-float animate-scale-in"
      >
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h2
              id="delete-modal-title"
              className="text-[15px] font-semibold text-slate-900"
            >
              {target.kind === 'schedule'
                ? 'Eliminar programación'
                : isReusableTask
                  ? 'Eliminar tarea reutilizable'
                  : 'Eliminar tarea'}
            </h2>

            {target.kind === 'task' ? (
              <p className="mt-1.5 text-xs sm:text-[13px] text-slate-500 leading-relaxed">
                ¿Seguro que deseas eliminar{' '}
                <span className="font-semibold text-slate-800">
                  &ldquo;{target.task.title}&rdquo;
                </span>
                ? Esta acción no se puede deshacer.
              </p>
            ) : (
              <p className="mt-1.5 text-xs sm:text-[13px] text-slate-500 leading-relaxed">
                Se eliminará la programación de{' '}
                <span className="font-semibold text-slate-800">
                  &ldquo;{target.schedule.title}&rdquo;
                </span>{' '}
                del {formatReadableDate(target.schedule.scheduledDate)} (
                {target.schedule.startTime}–{target.schedule.endTime}).
              </p>
            )}
          </div>
        </div>

        {isReusableTask && scheduleCount > 0 && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900">
            <Repeat2 className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Esta tarea reutilizable tiene{' '}
              <span className="font-bold">
                {scheduleCount}{' '}
                {scheduleCount === 1
                  ? 'programación asociada'
                  : 'programaciones asociadas'}
              </span>{' '}
              en el calendario. Si la eliminas, también se eliminarán{' '}
              {scheduleCount === 1
                ? 'esa programación'
                : 'todas esas programaciones'}
              .
            </p>
          </div>
        )}

        {isReusableInstance && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-800">
            <Repeat2 className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              La tarea reutilizable original{' '}
              <span className="font-semibold">NO se eliminará</span> y seguirá
              disponible para programarla en otros días.
            </p>
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onConfirm(target)}
            disabled={isDeleting}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-700 disabled:opacity-60"
          >
            {isDeleting
              ? 'Eliminando...'
              : target.kind === 'schedule'
                ? 'Eliminar programación'
                : 'Eliminar'}
          </button>
        </div>
      </div>
    </div>
  );
}
