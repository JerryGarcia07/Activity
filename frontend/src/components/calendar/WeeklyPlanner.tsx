import { useState } from 'react';
import {
  CollisionDetection,
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { Clock, GripVertical, Repeat2 } from 'lucide-react';
import {
  CreateScheduleInstancePayload,
  Task,
  TaskScheduleInstance,
  TaskType,
  UpdateScheduleInstancePayload,
} from '../../types/task';
import {
  calculateDroppedSchedule,
  isDateInPast,
  SLOT_HEIGHT_PX,
  SLOT_MINUTES,
  timeToMinutes,
  WeekDayInfo,
} from '../../utils/calendar';
import { getSolidTaskColor } from '../../utils/taskColors';
import { PendingTasksPanel } from './PendingTasksPanel';
import { DropPreviewState, WeeklyCalendarGrid } from './WeeklyCalendarGrid';
import { WeeklyProgressBar } from './WeeklyProgressBar';

interface WeeklyPlannerProps {
  weekDays: WeekDayInfo[];
  tasks: Task[];
  schedules: TaskScheduleInstance[];
  isMobilePanelOpen: boolean;
  onCloseMobilePanel: () => void;
  onCreateScheduleInstance: (
    taskId: string,
    payload: CreateScheduleInstancePayload,
    confirmationText?: string
  ) => Promise<unknown>;
  onUpdateScheduleInstance: (
    scheduleId: string,
    payload: UpdateScheduleInstancePayload,
    confirmationText?: string
  ) => Promise<unknown>;
  onToggleScheduleStatus: (schedule: TaskScheduleInstance) => void;
  onToggleTaskStatus: (task: Task) => void;
  onQuickScheduleTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onEditSchedule: (schedule: TaskScheduleInstance) => void;
  onDeleteTask: (task: Task) => void;
  onDeleteSchedule: (schedule: TaskScheduleInstance) => void;
  onDropScheduleToPool: (schedule: TaskScheduleInstance) => void;
  onBlockedPastDrop: () => void;
}

type ActiveDragData =
  | {
      kind: 'pool-task';
      task: Task;
      grabOffsetSlots: number;
    }
  | {
      kind: 'calendar-schedule';
      schedule: TaskScheduleInstance;
      grabOffsetSlots: number;
    };

const slotCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  if (pointerCollisions.length > 0) {
    return pointerCollisions;
  }
  // Como respaldo (p. ej. si el usuario suelta en el panel derecho), considerar solo 'pending-pool'
  // para no desviar nunca un arrastre desde un día cerrado hacia un día abierto vecino.
  return rectIntersection(args).filter((c) => c.id === 'pending-pool');
};

function getEventClientY(event: Event): number | null {
  if ('clientY' in event && typeof (event as MouseEvent).clientY === 'number') {
    return (event as MouseEvent).clientY;
  }
  if ('touches' in event && (event as TouchEvent).touches.length > 0) {
    return (event as TouchEvent).touches[0].clientY;
  }
  return null;
}

export function WeeklyPlanner({
  weekDays,
  tasks,
  schedules,
  isMobilePanelOpen,
  onCloseMobilePanel,
  onCreateScheduleInstance,
  onUpdateScheduleInstance,
  onToggleScheduleStatus,
  onToggleTaskStatus,
  onQuickScheduleTask,
  onEditTask,
  onEditSchedule,
  onDeleteTask,
  onDeleteSchedule,
  onDropScheduleToPool,
  onBlockedPastDrop,
}: WeeklyPlannerProps) {
  const [activeDrag, setActiveDrag] = useState<ActiveDragData | null>(null);
  const [dropPreview, setDropPreview] = useState<DropPreviewState | null>(null);

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 8,
      },
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const rawData = event.active.data.current as
      | { task: Task; source: 'pending' | 'reusable' }
      | { schedule: TaskScheduleInstance; source: 'calendar' }
      | undefined;
    if (!rawData) return;

    if (rawData.source === 'calendar') {
      const { schedule } = rawData;
      let grabOffsetSlots = 0;
      const clientY = getEventClientY(event.activatorEvent);
      const blockEl = document.querySelector(
        `[data-schedule-block-id="${schedule.id}"]`
      );
      if (clientY !== null && blockEl) {
        const rect = blockEl.getBoundingClientRect();
        const totalSlots = Math.max(
          1,
          Math.round(
            (timeToMinutes(schedule.endTime) -
              timeToMinutes(schedule.startTime)) /
              SLOT_MINUTES
          )
        );
        const clickedSlotOffset = Math.floor(
          (clientY - rect.top) / SLOT_HEIGHT_PX
        );
        grabOffsetSlots = Math.max(
          0,
          Math.min(totalSlots - 1, clickedSlotOffset)
        );
      }
      setActiveDrag({
        kind: 'calendar-schedule',
        schedule,
        grabOffsetSlots,
      });
    } else {
      setActiveDrag({
        kind: 'pool-task',
        task: rawData.task,
        grabOffsetSlots: 0,
      });
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    if (!activeDrag || !event.over) {
      setDropPreview(null);
      return;
    }

    const overData = event.over.data.current as
      | { type: 'calendar-slot'; isoDate: string; slotIndex: number }
      | { type: 'pending-pool' }
      | undefined;

    if (overData?.type === 'calendar-slot') {
      if (isDateInPast(overData.isoDate)) {
        setDropPreview(null);
        return;
      }

      const existingStart =
        activeDrag.kind === 'calendar-schedule'
          ? activeDrag.schedule.startTime
          : null;
      const existingEnd =
        activeDrag.kind === 'calendar-schedule'
          ? activeDrag.schedule.endTime
          : null;

      const { startTime, endTime } = calculateDroppedSchedule({
        slotIndex: overData.slotIndex,
        existingStartTime: existingStart,
        existingEndTime: existingEnd,
        grabOffsetSlots: activeDrag.grabOffsetSlots,
      });

      setDropPreview({
        isoDate: overData.isoDate,
        startTime,
        endTime,
        title:
          activeDrag.kind === 'calendar-schedule'
            ? activeDrag.schedule.title
            : activeDrag.task.title,
      });
    } else {
      setDropPreview(null);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const currentDrag = activeDrag;
    setActiveDrag(null);
    setDropPreview(null);

    if (!currentDrag || !event.over) return;

    const overData = event.over.data.current as
      | { type: 'calendar-slot'; isoDate: string; slotIndex: number }
      | { type: 'pending-pool' }
      | undefined;

    if (!overData) return;

    if (overData.type === 'calendar-slot') {
      if (isDateInPast(overData.isoDate)) {
        onBlockedPastDrop();
        return;
      }

      if (currentDrag.kind === 'pool-task') {
        const { startTime, endTime } = calculateDroppedSchedule({
          slotIndex: overData.slotIndex,
          existingStartTime: null,
          existingEndTime: null,
        });

        const isReusable = currentDrag.task.taskType === 'reusable';
        void onCreateScheduleInstance(
          currentDrag.task.id,
          {
            scheduledDate: overData.isoDate,
            startTime,
            endTime,
          },
          isReusable
            ? `Nueva programación añadida: ${startTime}–${endTime}`
            : `Programada: ${startTime}–${endTime}`
        );
      } else {
        const { schedule, grabOffsetSlots } = currentDrag;
        const { startTime, endTime } = calculateDroppedSchedule({
          slotIndex: overData.slotIndex,
          existingStartTime: schedule.startTime,
          existingEndTime: schedule.endTime,
          grabOffsetSlots,
        });

        const unchanged =
          schedule.scheduledDate === overData.isoDate &&
          schedule.startTime === startTime &&
          schedule.endTime === endTime;

        if (!unchanged) {
          void onUpdateScheduleInstance(schedule.id, {
            scheduledDate: overData.isoDate,
            startTime,
            endTime,
          });
        }
      }
      return;
    }

    if (
      overData.type === 'pending-pool' &&
      currentDrag.kind === 'calendar-schedule'
    ) {
      onDropScheduleToPool(currentDrag.schedule);
    }
  };

  const handleDragCancel = () => {
    setActiveDrag(null);
    setDropPreview(null);
  };

  const handleResizeSchedule = (
    schedule: TaskScheduleInstance,
    newEndTime: string
  ) => {
    void onUpdateScheduleInstance(
      schedule.id,
      {
        scheduledDate: schedule.scheduledDate,
        startTime: schedule.startTime,
        endTime: newEndTime,
      },
      `Duración actualizada: ${schedule.startTime}–${newEndTime}`
    );
  };

  const draggedCalendarTaskType: TaskType | null =
    activeDrag?.kind === 'calendar-schedule'
      ? activeDrag.schedule.taskType
      : null;

  const overlayTitle = activeDrag
    ? activeDrag.kind === 'calendar-schedule'
      ? activeDrag.schedule.title
      : activeDrag.task.title
    : '';
  const overlayTaskId = activeDrag
    ? activeDrag.kind === 'calendar-schedule'
      ? activeDrag.schedule.taskId
      : activeDrag.task.id
    : '';
  const overlayIsCompleted = activeDrag
    ? activeDrag.kind === 'calendar-schedule'
      ? activeDrag.schedule.status === 'completed'
      : activeDrag.task.status === 'completed'
    : false;
  const overlayIsReusable = activeDrag
    ? activeDrag.kind === 'calendar-schedule'
      ? activeDrag.schedule.taskType === 'reusable'
      : activeDrag.task.taskType === 'reusable'
    : false;
  const overlayColorHex = activeDrag
    ? activeDrag.kind === 'calendar-schedule'
      ? activeDrag.schedule.color
      : activeDrag.task.color
    : null;
  const overlaySolid = activeDrag
    ? getSolidTaskColor(overlayColorHex, overlayTaskId, overlayIsCompleted)
    : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={slotCollisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="flex flex-1 flex-row min-h-0 overflow-hidden">
        <div className="flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden">
          <WeeklyProgressBar weekDays={weekDays} schedules={schedules} />
          <WeeklyCalendarGrid
            weekDays={weekDays}
            schedules={schedules}
            dropPreview={dropPreview}
            onToggleStatus={onToggleScheduleStatus}
            onEditSchedule={onEditSchedule}
            onDeleteSchedule={onDeleteSchedule}
            onResizeSchedule={handleResizeSchedule}
          />
        </div>

        <PendingTasksPanel
          tasks={tasks}
          draggedCalendarTaskType={draggedCalendarTaskType}
          isMobileOpen={isMobilePanelOpen}
          onCloseMobile={onCloseMobilePanel}
          onToggleStatus={onToggleTaskStatus}
          onQuickSchedule={onQuickScheduleTask}
          onEditTask={onEditTask}
          onDeleteTask={onDeleteTask}
        />
      </div>

      <DragOverlay dropAnimation={null}>
        {activeDrag && overlaySolid ? (
          <div
            style={{
              backgroundColor: overlaySolid.backgroundColor,
              borderColor: overlaySolid.borderColor,
              color: overlaySolid.textColor,
            }}
            className="relative overflow-hidden w-56 rounded-xl border pl-3.5 pr-3 py-2.5 shadow-float pointer-events-none"
          >
            <span
              aria-hidden="true"
              style={{ backgroundColor: overlaySolid.accentColor }}
              className="absolute inset-y-0 left-0 w-1"
            />
            <div className="flex items-center gap-1.5 text-white">
              {overlayIsReusable ? (
                <Repeat2 className="h-3.5 w-3.5 text-white shrink-0" />
              ) : (
                <GripVertical className="h-3.5 w-3.5 text-white shrink-0" />
              )}
              <p className="text-xs font-semibold truncate text-white">
                {overlayTitle}
              </p>
            </div>
            {dropPreview ? (
              <p
                style={{ color: overlaySolid.metaTextColor }}
                className="mt-1 flex items-center gap-1 text-[11px] font-semibold tabular-nums"
              >
                <Clock className="h-3 w-3" />
                {dropPreview.startTime}–{dropPreview.endTime}
              </p>
            ) : (
              <p
                style={{ color: overlaySolid.metaTextColor }}
                className="mt-0.5 text-[10.5px]"
              >
                {overlayIsReusable && activeDrag.kind === 'pool-task'
                  ? 'Crear nueva programación en el calendario'
                  : 'Arrastra a un horario del calendario'}
              </p>
            )}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
