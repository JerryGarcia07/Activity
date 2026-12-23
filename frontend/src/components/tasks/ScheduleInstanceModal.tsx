import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CalendarPlus,
  Clock,
  Pencil,
  Repeat2,
  Trash2,
  X,
} from 'lucide-react';
import {
  CreateScheduleInstancePayload,
  Task,
  TaskScheduleInstance,
  TaskStatus,
  UpdateScheduleInstancePayload,
} from '../../types/task';
import {
  formatDurationLabel,
  generateHalfHourTimeOptions,
  isDateInPast,
  minutesToTime,
  timeToMinutes,
  toIsoDateString,
} from '../../utils/calendar';

export type ScheduleModalTarget =
  | { mode: 'create'; task: Task; initialDate?: string }
  | { mode: 'edit'; schedule: TaskScheduleInstance; parentTask?: Task };

interface ScheduleInstanceModalProps {
  target: ScheduleModalTarget | null;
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

const START_OPTIONS = generateHalfHourTimeOptions(false); // 00:00 .. 23:30
const END_OPTIONS = generateHalfHourTimeOptions(true).slice(1); // 00:30 .. 24:00

export function ScheduleInstanceModal({
  target,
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

  const validEndOptions = useMemo(() => {
    const startMins = timeToMinutes(startTime);
    return END_OPTIONS.filter((opt) => timeToMinutes(opt) > startMins);
  }, [startTime]);

  const handleStartTimeChange = (nextStart: string) => {
    setStartTime(nextStart);
    const nextStartMins = timeToMinutes(nextStart);
    const currentEndMins = timeToMinutes(endTime);
    if (currentEndMins <= nextStartMins) {
      const adjustedEnd = Math.min(1440, nextStartMins + 60);
      setEndTime(
        minutesToTime(
          adjustedEnd > nextStartMins ? adjustedEnd : nextStartMins + 30
        )
      );
    }
  };

  if (!target) return null;

  const isCreate = target.mode === 'create';
  const todayIso = toIsoDateString(new Date());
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
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="schedule-modal-title"
        className="relative z-10 w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-float animate-scale-in"
      >
        <div className="flex items-start justify-between gap-2 pb-3.5 border-b border-slate-100">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              {isReusable ? (
                <Repeat2 className="h-4 w-4" />
              ) : (
                <CalendarPlus className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="schedule-modal-title"
                className="text-base font-bold text-slate-900 tracking-tight"
              >
                {isCreate ? 'Programar en el calendario' : 'Editar programación'}
              </h2>
              <p className="text-xs font-medium text-slate-600 truncate mt-0.5">
                {taskTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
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
            <p className="rounded-xl bg-slate-50 border border-slate-200/70 px-3 py-2 text-xs text-slate-600 leading-relaxed">
              {taskDescription}
            </p>
          )}

          {isReusable && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-[11px] text-indigo-800">
              <span className="leading-snug">
                {isCreate
                  ? 'Se añadirá una nueva programación independiente; la tarea original seguirá disponible.'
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
                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-indigo-200 px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 shrink-0"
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
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Pencil className="h-3.5 w-3.5" />
              Editar título o descripción de la tarea
            </button>
          )}

          {isExistingPastSchedule && (
            <div className="rounded-xl border border-slate-200 bg-slate-100/90 px-3.5 py-2.5 text-[11px] font-medium text-slate-600 leading-relaxed">
              Esta programación pertenece a un día ya terminado (cerrado). Puedes
              revisar o cambiar su estado, o moverla a hoy o a una fecha futura.
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label
                htmlFor="schedule-date"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Fecha
              </label>
              <input
                id="schedule-date"
                type="date"
                min={isExistingPastSchedule ? undefined : todayIso}
                value={scheduledDate}
                onChange={(e) => {
                  setScheduledDate(e.target.value);
                  if (
                    e.target.value &&
                    e.target.value !== originalScheduleDate &&
                    isDateInPast(e.target.value)
                  ) {
                    setFormError(
                      'Este día ya terminó; no se pueden agregar más tareas.'
                    );
                  } else {
                    setFormError(null);
                  }
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
              />
              {isSelectedDateBlocked && (
                <p className="mt-1 text-[11px] font-medium text-rose-600">
                  Este día ya terminó; no se pueden agregar más tareas.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="schedule-start"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Hora de inicio
                </label>
                <select
                  id="schedule-start"
                  value={startTime}
                  onChange={(e) => handleStartTimeChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                >
                  {START_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="schedule-end"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Hora de fin
                </label>
                <select
                  id="schedule-end"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                >
                  {validEndOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 tabular-nums">
                <Clock className="h-3 w-3" />
                Duración: {formatDurationLabel(startTime, endTime)}
              </span>
            </div>
          </div>

          {!isCreate && (
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Estado de esta programación
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStatus('pending')}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                    status === 'pending'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Pendiente
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('completed')}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                    status === 'completed'
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Completada
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            {!isCreate ? (
              <button
                type="button"
                onClick={() => {
                  const s = target.schedule;
                  onClose();
                  onDeleteSchedule(s);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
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
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting || isSelectedDateBlocked}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-700 disabled:opacity-60"
              >
                {isSubmitting
                  ? 'Guardando...'
                  : isCreate
                    ? 'Programar'
                    : 'Guardar horario'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
