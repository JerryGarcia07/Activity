import { FormEvent, useEffect, useState } from 'react';
import { CalendarPlus, Pencil, Repeat2, Trash2, X } from 'lucide-react';
import {
  CreateScheduleInstancePayload,
  Task,
  TaskScheduleInstance,
  TaskStatus,
  UpdateScheduleInstancePayload,
} from '../../types/task';
import {
  isDateInPast,
  timeToMinutes,
  toIsoDateString,
  WeekDayInfo,
} from '../../utils/calendar';
import { QuickScheduleFields } from './QuickScheduleFields';

export type ScheduleModalTarget =
  | { mode: 'create'; task: Task; initialDate?: string }
  | { mode: 'edit'; schedule: TaskScheduleInstance; parentTask?: Task };

interface ScheduleInstanceModalProps {
  target: ScheduleModalTarget | null;
  weekDays?: WeekDayInfo[];
  isSubmitting: boolean;
  onClose: () => void;
  onCreateSchedule: (
    taskId: string,
    payload: CreateScheduleInstancePayload
  ) => Promise<void>;
  onUpdateSchedule: (
    scheduleId: string,
    payload: UpdateScheduleInstancePayload
  ) => Promise<void>;
  onDeleteSchedule: (schedule: TaskScheduleInstance) => void;
  onEditOriginalTask: (task: Task) => void;
}

export function ScheduleInstanceModal({
  target,
  weekDays,
  isSubmitting,
  onClose,
  onCreateSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
  onEditOriginalTask,
}: ScheduleInstanceModalProps) {
  const [scheduledDate, setScheduledDate] = useState(toIsoDateString(new Date()));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [status, setStatus] = useState<TaskStatus>('pending');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!target) return;
    setFormError(null);

    if (target.mode === 'create') {
      setScheduledDate(target.initialDate ?? toIsoDateString(new Date()));
      setStartTime('09:00');
      setEndTime('10:00');
      setStatus('pending');
    } else {
      setScheduledDate(target.schedule.scheduledDate);
      setStartTime(target.schedule.startTime);
      setEndTime(target.schedule.endTime);
      setStatus(target.schedule.status);
    }
  }, [target]);

  if (!target) return null;

  const isCreate = target.mode === 'create';
  const originalScheduleDate =
    target.mode === 'edit' ? target.schedule.scheduledDate : null;
  const isExistingPastSchedule = Boolean(
    originalScheduleDate && isDateInPast(originalScheduleDate)
  );
  const isSelectedDateBlocked = Boolean(
    scheduledDate &&
      scheduledDate !== originalScheduleDate &&
      isDateInPast(scheduledDate)
  );
  const taskTitle = isCreate ? target.task.title : target.schedule.title;
  const taskDescription = isCreate
    ? target.task.description
    : target.schedule.description;
  const taskType = isCreate ? target.task.taskType : target.schedule.taskType;
  const isReusable = taskType === 'reusable';

  const handleDateChange = (nextDate: string) => {
    setScheduledDate(nextDate);
    if (
      nextDate &&
      nextDate !== originalScheduleDate &&
      isDateInPast(nextDate)
    ) {
      setFormError('Este día ya terminó; no se pueden agregar más tareas.');
    } else {
      setFormError(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!scheduledDate) {
      setFormError('Selecciona una fecha válida.');
      return;
    }
    if (isSelectedDateBlocked) {
      setFormError('Este día ya terminó; no se pueden agregar más tareas.');
      return;
    }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setFormError(
        'La hora de finalización debe ser posterior a la hora de inicio.'
      );
      return;
    }

    try {
      if (target.mode === 'create') {
        await onCreateSchedule(target.task.id, {
          scheduledDate,
          startTime,
          endTime,
        });
      } else {
        await onUpdateSchedule(target.schedule.id, {
          scheduledDate,
          startTime,
          endTime,
          status,
        });
      }
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la programación.'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div
        className="fixed inset-0 bg-espresso/45 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="schedule-modal-title"
        data-testid="schedule-instance-modal"
        className="relative z-10 w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white border border-sand p-5 sm:p-6 shadow-warmCard animate-scale-in"
      >
        {/* Indicador visual de bottom sheet en móvil */}
        <div
          aria-hidden="true"
          className="sm:hidden mx-auto mb-3 h-1 w-10 rounded-full bg-sand"
        />

        <div className="flex items-start justify-between gap-2 pb-3.5 border-b border-sandLight">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-peachTint text-solar ring-1 ring-solar/15">
              {isReusable ? (
                <Repeat2 className="h-4 w-4" />
              ) : (
                <CalendarPlus className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="schedule-modal-title"
                className="font-display text-base text-espresso tracking-tight"
              >
                {isCreate ? 'Programar tarea' : 'Reprogramar tarea'}
              </h2>
              <p className="text-xs font-semibold text-taupe truncate mt-0.5">
                {taskTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-full bg-creamTrack flex items-center justify-center text-espresso hover:bg-solar hover:text-white transition-colors"
            aria-label="Cerrar modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {formError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          {taskDescription && (
            <p className="rounded-xl bg-softCream border border-sandLight px-3 py-2 text-xs text-cocoa leading-relaxed">
              {taskDescription}
            </p>
          )}

          {isReusable && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-pinkPop/30 bg-pinkTint/60 px-3.5 py-2.5 text-[11px] text-espresso">
              <span className="leading-snug">
                {isCreate
                  ? 'Se añadirá una programación independiente; la tarea original seguirá disponible.'
                  : 'Este ajuste solo afecta esta programación. Las demás permanecen iguales.'}
              </span>
              {!isCreate && target.parentTask && (
                <button
                  type="button"
                  onClick={() => {
                    const parent = target.parentTask!;
                    onClose();
                    onEditOriginalTask(parent);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-pinkPop/30 px-2 py-1 text-[11px] font-bold text-reusablePink hover:bg-pinkTint shrink-0"
                >
                  <Pencil className="h-3 w-3" />
                  Original
                </button>
              )}
            </div>
          )}

          {!isCreate && !isReusable && target.parentTask && (
            <button
              type="button"
              onClick={() => {
                const parent = target.parentTask!;
                onClose();
                onEditOriginalTask(parent);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-sand bg-softCream px-3 py-2 text-xs font-bold text-espresso hover:bg-peachTint"
            >
              <Pencil className="h-3.5 w-3.5" />
              Editar título o descripción de la tarea
            </button>
          )}

          {isExistingPastSchedule && (
            <div className="rounded-xl border border-sand bg-creamTrack px-3.5 py-2.5 text-[11px] font-medium text-taupe leading-relaxed">
              Esta programación pertenece a un día ya terminado (cerrado). Puedes
              revisar o cambiar su estado, o moverla a hoy o a una fecha futura.
            </div>
          )}

          <div className="rounded-2xl border border-sandLight bg-softCream p-3.5">
            <QuickScheduleFields
              idPrefix="schedule"
              weekDays={weekDays}
              scheduledDate={scheduledDate}
              startTime={startTime}
              endTime={endTime}
              originalDate={originalScheduleDate}
              onDateChange={handleDateChange}
              onStartTimeChange={setStartTime}
              onEndTimeChange={setEndTime}
            />
          </div>

          {!isCreate && (
            <div>
              <span className="block text-xs font-bold text-espresso mb-1.5">
                Estado de esta programación
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStatus('pending')}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                    status === 'pending'
                      ? 'border-espresso bg-espresso text-white'
                      : 'border-sand bg-softCream text-taupe hover:bg-creamTrack'
                  }`}
                >
                  Pendiente
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('completed')}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                    status === 'completed'
                      ? 'border-emeraldDone bg-emeraldDone text-white'
                      : 'border-sand bg-softCream text-taupe hover:bg-creamTrack'
                  }`}
                >
                  Completada
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-sandLight">
            {!isCreate ? (
              <button
                type="button"
                onClick={() => {
                  const s = target.schedule;
                  onClose();
                  onDeleteSchedule(s);
                }}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Eliminar
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="rounded-full border border-sand bg-white px-4 py-2 text-xs font-bold text-taupe hover:bg-creamTrack hover:text-espresso"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting || isSelectedDateBlocked}
                data-testid="schedule-modal-submit"
                className="rounded-full bg-solar px-5 py-2 text-xs font-bold text-white shadow-warmBtn hover:bg-solarDark disabled:opacity-60"
              >
                {isSubmitting
                  ? 'Guardando...'
                  : isCreate
                    ? 'Confirmar programación'
                    : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
