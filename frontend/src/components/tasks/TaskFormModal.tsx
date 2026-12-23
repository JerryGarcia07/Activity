import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CalendarX2,
  CheckCircle2,
  Clock,
  Info,
  Repeat2,
  X,
} from 'lucide-react';
import {
  CreateTaskPayload,
  Task,
  TaskStatus,
  TaskType,
  UpdateTaskPayload,
} from '../../types/task';
import {
  formatDurationLabel,
  generateHalfHourTimeOptions,
  isDateInPast,
  minutesToTime,
  timeToMinutes,
  toIsoDateString,
} from '../../utils/calendar';
import { pickNextTaskColor } from '../../utils/taskColors';

interface TaskFormModalProps {
  isOpen: boolean;
  editingTask: Task | null;
  existingTasks?: Task[];
  defaultTaskType?: TaskType;
  isSubmitting: boolean;
  onClose: () => void;
  onCreate: (payload: CreateTaskPayload) => Promise<void>;
  onUpdate: (id: string, payload: UpdateTaskPayload) => Promise<void>;
}

const START_OPTIONS = generateHalfHourTimeOptions(false); // 00:00 .. 23:30
const END_OPTIONS = generateHalfHourTimeOptions(true).slice(1); // 00:30 .. 24:00

export function TaskFormModal({
  isOpen,
  editingTask,
  existingTasks = [],
  defaultTaskType = 'single',
  isSubmitting,
  onClose,
  onCreate,
  onUpdate,
}: TaskFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [taskType, setTaskType] = useState<TaskType>('single');
  const [status, setStatus] = useState<TaskStatus>('pending');
  const [hasSchedule, setHasSchedule] = useState(false);
  const [scheduledDate, setScheduledDate] = useState(toIsoDateString(new Date()));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);

    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description ?? '');
      setTaskType(editingTask.taskType);
      setStatus(editingTask.status);
      const isSingleScheduled =
        editingTask.taskType === 'single' &&
        Boolean(
          editingTask.scheduledDate &&
            editingTask.startTime &&
            editingTask.endTime
        );
      setHasSchedule(isSingleScheduled);
      setScheduledDate(
        editingTask.scheduledDate ?? toIsoDateString(new Date())
      );
      setStartTime(editingTask.startTime ?? '09:00');
      setEndTime(editingTask.endTime ?? '10:00');
    } else {
      setTitle('');
      setDescription('');
      setTaskType(defaultTaskType);
      setStatus('pending');
      setHasSchedule(false); // Siempre opcional y desactivada por defecto
      setScheduledDate(toIsoDateString(new Date()));
      setStartTime('09:00');
      setEndTime('10:00');
    }
  }, [isOpen, editingTask, defaultTaskType]);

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

  if (!isOpen) return null;

  const isEditingReusable = Boolean(editingTask && taskType === 'reusable');
  const cannotDowngradeToSingle = Boolean(
    editingTask &&
      editingTask.taskType === 'reusable' &&
      editingTask.schedules.length > 1
  );

  const todayIso = toIsoDateString(new Date());
  const isEditingExistingPastSingle = Boolean(
    editingTask &&
      editingTask.taskType === 'single' &&
      editingTask.scheduledDate &&
      isDateInPast(editingTask.scheduledDate)
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('El título es obligatorio.');
      return;
    }

    const shouldSendSchedule =
      (!editingTask && hasSchedule) ||
      (Boolean(editingTask) && taskType === 'single' && hasSchedule);

    if (shouldSendSchedule) {
      if (!scheduledDate) {
        setFormError('Selecciona una fecha para programar la tarea.');
        return;
      }
      const isKeepingSamePastDate = Boolean(
        editingTask && editingTask.scheduledDate === scheduledDate
      );
      if (!isKeepingSamePastDate && isDateInPast(scheduledDate)) {
        setFormError(
          'Este día ya terminó; no se pueden agregar más tareas.'
        );
        return;
      }
      if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
        setFormError(
          'La hora de finalización debe ser posterior a la hora de inicio.'
        );
        return;
      }
    }

    try {
      if (editingTask) {
        const updatePayload: UpdateTaskPayload = {
          title: trimmedTitle,
          description: description.trim() || null,
          taskType,
        };

        if (taskType === 'single') {
          updatePayload.status = status;
          updatePayload.scheduledDate = hasSchedule ? scheduledDate : null;
          updatePayload.startTime = hasSchedule ? startTime : null;
          updatePayload.endTime = hasSchedule ? endTime : null;
        }

        await onUpdate(editingTask.id, updatePayload);
      } else {
        const assignedColor = pickNextTaskColor(
          existingTasks,
          hasSchedule ? scheduledDate : null
        );
        await onCreate({
          title: trimmedTitle,
          description: description.trim() || null,
          taskType,
          color: assignedColor,
          scheduledDate: hasSchedule ? scheduledDate : null,
          startTime: hasSchedule ? startTime : null,
          endTime: hasSchedule ? endTime : null,
        });
      }
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Error al guardar la tarea.'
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
        aria-labelledby="task-modal-title"
        className="relative z-10 w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-float animate-scale-in"
      >
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
          <div>
            <h2
              id="task-modal-title"
              className="text-base font-bold text-slate-900 tracking-tight"
            >
              {editingTask
                ? editingTask.taskType === 'reusable'
                  ? 'Editar tarea original'
                  : 'Editar tarea'
                : 'Nueva tarea'}
            </h2>
            {editingTask?.taskType === 'reusable' && (
              <p className="text-[11px] text-slate-500 mt-0.5">
                Los cambios de nombre o descripción se aplican a la tarea base.
              </p>
            )}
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

          {/* Selector de tipo de tarea: Única vs Reutilizable */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tipo de tarea
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={cannotDowngradeToSingle}
                onClick={() => setTaskType('single')}
                className={`flex items-start gap-2 rounded-xl border p-2.5 text-left transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                  taskType === 'single'
                    ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <CheckCircle2
                  className={`h-4 w-4 mt-0.5 shrink-0 ${
                    taskType === 'single' ? 'text-indigo-600' : 'text-slate-400'
                  }`}
                />
                <div>
                  <span
                    className={`block text-xs font-semibold ${
                      taskType === 'single'
                        ? 'text-indigo-950'
                        : 'text-slate-700'
                    }`}
                  >
                    Tarea única
                  </span>
                  <span className="block text-[10px] text-slate-500 leading-tight mt-0.5">
                    Se realiza una vez
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTaskType('reusable')}
                className={`flex items-start gap-2 rounded-xl border p-2.5 text-left transition-all ${
                  taskType === 'reusable'
                    ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <Repeat2
                  className={`h-4 w-4 mt-0.5 shrink-0 ${
                    taskType === 'reusable'
                      ? 'text-indigo-600'
                      : 'text-slate-400'
                  }`}
                />
                <div>
                  <span
                    className={`block text-xs font-semibold ${
                      taskType === 'reusable'
                        ? 'text-indigo-950'
                        : 'text-slate-700'
                    }`}
                  >
                    Reutilizable
                  </span>
                  <span className="block text-[10px] text-slate-500 leading-tight mt-0.5">
                    Múltiples días/horas
                  </span>
                </div>
              </button>
            </div>
            {cannotDowngradeToSingle && (
              <p className="mt-1.5 text-[11px] text-amber-700">
                Esta tarea tiene {editingTask?.schedules.length} programaciones
                activas; conserva el tipo reutilizable.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-title"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Título <span className="text-rose-500">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                taskType === 'reusable'
                  ? 'Ej. Trabajar, Estudiar inglés, Ejercicio'
                  : 'Ej. Preparar presentación semanal'
              }
              autoFocus
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="task-desc"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Descripción <span className="font-normal text-slate-400">(opcional)</span>
            </label>
            <textarea
              id="task-desc"
              rows={2}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalles o notas breves..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none resize-none"
            />
          </div>

          {editingTask && taskType === 'single' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Estado
              </label>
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

          {isEditingReusable ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs text-indigo-900">
              <Info className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Esta tarea tiene{' '}
                <span className="font-bold">
                  {editingTask?.schedules.length ?? 0}
                </span>{' '}
                {(editingTask?.schedules.length ?? 0) === 1
                  ? 'programación asociada.'
                  : 'programaciones asociadas.'}{' '}
                Para cambiar la fecha, el horario o el estado de una ocasión
                específica, haz clic directamente sobre ella en el calendario.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    id="task-has-schedule"
                    type="checkbox"
                    checked={hasSchedule}
                    onChange={(e) => setHasSchedule(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-xs font-semibold text-slate-700">
                    Asignar fecha y horario en el calendario
                  </span>
                </label>

                {hasSchedule && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 shrink-0 tabular-nums">
                    <Clock className="h-3 w-3" />
                    {formatDurationLabel(startTime, endTime)}
                  </span>
                )}
              </div>

              {!hasSchedule && !editingTask && (
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {taskType === 'reusable'
                    ? 'Se guardará en tus tareas reutilizables para que puedas arrastrarla o programarla en múltiples días.'
                    : 'Se guardará en pendientes sin horario para que puedas arrastrarla o programarla cuando quieras.'}
                </p>
              )}

              {hasSchedule && (
                <div className="space-y-3 pt-1">
                  <div>
                    <label
                      htmlFor="task-date"
                      className="block text-[11px] font-semibold text-slate-600 mb-1"
                    >
                      Fecha programada
                    </label>
                    <input
                      id="task-date"
                      type="date"
                      min={isEditingExistingPastSingle ? undefined : todayIso}
                      value={scheduledDate}
                      onChange={(e) => {
                        setScheduledDate(e.target.value);
                        if (
                          e.target.value &&
                          e.target.value !== editingTask?.scheduledDate &&
                          isDateInPast(e.target.value)
                        ) {
                          setFormError(
                            'Este día ya terminó; no se pueden agregar más tareas.'
                          );
                        } else {
                          setFormError(null);
                        }
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                    />
                    {scheduledDate &&
                      scheduledDate !== editingTask?.scheduledDate &&
                      isDateInPast(scheduledDate) && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">
                          Este día ya terminó; no se pueden agregar más tareas.
                        </p>
                      )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="task-start"
                        className="block text-[11px] font-semibold text-slate-600 mb-1"
                      >
                        Hora de inicio
                      </label>
                      <select
                        id="task-start"
                        value={startTime}
                        onChange={(e) => handleStartTimeChange(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 tabular-nums focus:border-indigo-500 focus:outline-none"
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
                        htmlFor="task-end"
                        className="block text-[11px] font-semibold text-slate-600 mb-1"
                      >
                        Hora de finalización
                      </label>
                      <select
                        id="task-end"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 tabular-nums focus:border-indigo-500 focus:outline-none"
                      >
                        {validEndOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {editingTask &&
                    taskType === 'single' &&
                    editingTask.schedules.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setHasSchedule(false)}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 hover:text-rose-600"
                      >
                        <CalendarX2 className="h-3.5 w-3.5" />
                        Quitar del calendario y devolver a pendientes
                      </button>
                    )}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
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
              disabled={isSubmitting}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-700 disabled:opacity-60"
            >
              {isSubmitting
                ? 'Guardando...'
                : editingTask
                  ? 'Guardar cambios'
                  : 'Crear tarea'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
