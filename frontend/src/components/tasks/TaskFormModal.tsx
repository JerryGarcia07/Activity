import { FormEvent, useEffect, useState } from 'react';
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
  isDateInPast,
  timeToMinutes,
  toIsoDateString,
  WeekDayInfo,
} from '../../utils/calendar';
import { pickNextTaskColor } from '../../utils/taskColors';
import { QuickScheduleFields } from './QuickScheduleFields';

interface TaskFormModalProps {
  isOpen: boolean;
  editingTask: Task | null;
  existingTasks?: Task[];
  weekDays?: WeekDayInfo[];
  defaultTaskType?: TaskType;
  isSubmitting: boolean;
  onClose: () => void;
  onCreate: (payload: CreateTaskPayload) => Promise<void>;
  onUpdate: (id: string, payload: UpdateTaskPayload) => Promise<void>;
}

export function TaskFormModal({
  isOpen,
  editingTask,
  existingTasks = [],
  weekDays,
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
      setHasSchedule(false); // Opcional y desactivada por defecto
      setScheduledDate(toIsoDateString(new Date()));
      setStartTime('09:00');
      setEndTime('10:00');
    }
  }, [isOpen, editingTask, defaultTaskType]);

  if (!isOpen) return null;

  const isEditingReusable = Boolean(editingTask && taskType === 'reusable');
  const cannotDowngradeToSingle = Boolean(
    editingTask &&
      editingTask.taskType === 'reusable' &&
      editingTask.schedules.length > 1
  );

  const handleDateChange = (nextDate: string) => {
    setScheduledDate(nextDate);
    if (
      nextDate &&
      nextDate !== editingTask?.scheduledDate &&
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
        className="fixed inset-0 bg-espresso/45 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        className="relative z-10 w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white border border-sand p-5 sm:p-6 shadow-warmCard animate-scale-in"
      >
        {/* Indicador visual de bottom sheet en móvil */}
        <div
          aria-hidden="true"
          className="sm:hidden mx-auto mb-3 h-1 w-10 rounded-full bg-sand"
        />

        <div className="flex items-center justify-between pb-3.5 border-b border-sandLight">
          <div>
            <h2
              id="task-modal-title"
              className="font-display text-lg text-espresso tracking-tight"
            >
              {editingTask
                ? editingTask.taskType === 'reusable'
                  ? 'Editar tarea original'
                  : 'Editar tarea'
                : 'Nueva tarea'}
            </h2>
            {editingTask?.taskType === 'reusable' && (
              <p className="text-[11px] text-taupe mt-0.5">
                Los cambios de nombre o descripción se aplican a la tarea base.
              </p>
            )}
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

          {/* Selector de tipo de tarea: Única vs Reutilizable */}
          <div>
            <span className="block text-xs font-bold text-espresso mb-1.5">
              Tipo de tarea
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={cannotDowngradeToSingle}
                onClick={() => setTaskType('single')}
                className={`flex items-start gap-2 rounded-xl border p-2.5 text-left transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                  taskType === 'single'
                    ? 'border-solar bg-peachTint/70 ring-1 ring-solar/20'
                    : 'border-sand bg-softCream hover:bg-creamTrack'
                }`}
              >
                <CheckCircle2
                  className={`h-4 w-4 mt-0.5 shrink-0 ${
                    taskType === 'single' ? 'text-solar' : 'text-muted'
                  }`}
                />
                <div>
                  <span
                    className={`block text-xs font-bold ${
                      taskType === 'single' ? 'text-espresso' : 'text-taupe'
                    }`}
                  >
                    Tarea única
                  </span>
                  <span className="block text-[10px] text-taupe leading-tight mt-0.5">
                    Se realiza una vez
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTaskType('reusable')}
                className={`flex items-start gap-2 rounded-xl border p-2.5 text-left transition-all ${
                  taskType === 'reusable'
                    ? 'border-pinkPop bg-pinkTint/70 ring-1 ring-pinkPop/20'
                    : 'border-sand bg-softCream hover:bg-creamTrack'
                }`}
              >
                <Repeat2
                  className={`h-4 w-4 mt-0.5 shrink-0 ${
                    taskType === 'reusable'
                      ? 'text-reusablePink'
                      : 'text-muted'
                  }`}
                />
                <div>
                  <span
                    className={`block text-xs font-bold ${
                      taskType === 'reusable' ? 'text-espresso' : 'text-taupe'
                    }`}
                  >
                    Reutilizable
                  </span>
                  <span className="block text-[10px] text-taupe leading-tight mt-0.5">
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
              className="block text-xs font-bold text-espresso mb-1"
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
              className="w-full rounded-xl border border-sand bg-softCream px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted focus:bg-white focus:border-solar focus:ring-4 focus:ring-solar/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="task-desc"
              className="block text-xs font-bold text-espresso mb-1"
            >
              Descripción{' '}
              <span className="font-normal text-muted">(opcional)</span>
            </label>
            <textarea
              id="task-desc"
              rows={2}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalles o notas breves..."
              className="w-full rounded-xl border border-sand bg-softCream px-3.5 py-2 text-sm text-espresso placeholder:text-muted focus:bg-white focus:border-solar focus:ring-4 focus:ring-solar/15 focus:outline-none resize-none"
            />
          </div>

          {editingTask && taskType === 'single' && (
            <div>
              <label className="block text-xs font-bold text-espresso mb-1.5">
                Estado
              </label>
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

          {isEditingReusable ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-pinkPop/30 bg-pinkTint/60 p-3.5 text-xs text-espresso">
              <Info className="h-4 w-4 text-reusablePink shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Esta tarea tiene{' '}
                <span className="font-bold">
                  {editingTask?.schedules.length ?? 0}
                </span>{' '}
                {(editingTask?.schedules.length ?? 0) === 1
                  ? 'programación asociada.'
                  : 'programaciones asociadas.'}{' '}
                Para cambiar la fecha, el horario o el estado de una ocasión
                específica, toca directamente sobre ella en el calendario.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-sandLight bg-softCream p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none min-w-0">
                  <input
                    id="task-has-schedule"
                    type="checkbox"
                    checked={hasSchedule}
                    onChange={(e) => setHasSchedule(e.target.checked)}
                    data-testid="task-auto-schedule-toggle"
                    className="h-4 w-4 shrink-0 rounded border-sand accent-solar"
                  />
                  <span className="text-xs font-bold text-espresso leading-snug">
                    Agendar automáticamente en el calendario al guardar
                  </span>
                </label>

                {hasSchedule && (
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white border border-sand px-2 py-0.5 text-[10.5px] font-bold text-solar shrink-0 tabular-nums">
                    <Clock className="h-3 w-3" />
                    {formatDurationLabel(startTime, endTime)}
                  </span>
                )}
              </div>

              {!hasSchedule && !editingTask && (
                <p className="text-[11px] text-taupe leading-relaxed">
                  {taskType === 'reusable'
                    ? 'Se guardará en tus tareas reutilizables para que puedas arrastrarla o programarla en múltiples días.'
                    : 'Se guardará en pendientes sin horario para que puedas arrastrarla o programarla cuando quieras.'}
                </p>
              )}

              {hasSchedule && (
                <div className="pt-1">
                  <QuickScheduleFields
                    idPrefix="task"
                    weekDays={weekDays}
                    scheduledDate={scheduledDate}
                    startTime={startTime}
                    endTime={endTime}
                    originalDate={editingTask?.scheduledDate ?? null}
                    onDateChange={handleDateChange}
                    onStartTimeChange={setStartTime}
                    onEndTimeChange={setEndTime}
                  />

                  {editingTask &&
                    taskType === 'single' &&
                    editingTask.schedules.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setHasSchedule(false)}
                        className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-taupe hover:text-rose-600"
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
              className="rounded-full border border-sand bg-white px-4 py-2 text-xs font-bold text-taupe hover:bg-creamTrack hover:text-espresso"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              data-testid="task-modal-submit"
              className="rounded-full bg-solar px-5 py-2 text-xs font-bold text-white shadow-warmBtn hover:bg-solarDark disabled:opacity-60"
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
