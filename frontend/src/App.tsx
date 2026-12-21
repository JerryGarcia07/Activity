import { useMemo, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { WeeklyPlanner } from './components/calendar/WeeklyPlanner';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import {
  DeleteConfirmModal,
  DeleteTarget,
} from './components/tasks/DeleteConfirmModal';
import {
  ScheduleInstanceModal,
  ScheduleModalTarget,
} from './components/tasks/ScheduleInstanceModal';
import { TaskFormModal } from './components/tasks/TaskFormModal';
import { TaskListView } from './components/tasks/TaskListView';
import { ToastContainer } from './components/ui/ToastContainer';
import { useTasks } from './hooks/useTasks';
import { ActiveSection, Task, TaskScheduleInstance } from './types/task';
import {
  addDays,
  formatWeekRangeLabel,
  getMondayOfWeek,
  getWeekDays,
  parseIsoDateLocal,
  toIsoDateString,
} from './utils/calendar';

export function App() {
  const {
    tasks,
    allSchedules,
    isLoading,
    isMutating,
    loadError,
    toasts,
    dismissToast,
    refreshTasks,
    createTask,
    updateTask,
    createScheduleInstance,
    updateScheduleInstance,
    toggleScheduleStatus,
    deleteScheduleInstance,
    toggleTaskStatus,
    deleteTask,
  } = useTasks();

  const [activeSection, setActiveSection] = useState<ActiveSection>('planner');
  const [currentWeekMonday, setCurrentWeekMonday] = useState<Date>(() =>
    getMondayOfWeek(new Date())
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileTasksPanelOpen, setIsMobileTasksPanelOpen] = useState(false);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [scheduleModalTarget, setScheduleModalTarget] =
    useState<ScheduleModalTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const weekDays = useMemo(
    () => getWeekDays(currentWeekMonday),
    [currentWeekMonday]
  );

  const weekRangeLabel = useMemo(
    () => formatWeekRangeLabel(weekDays),
    [weekDays]
  );

  const isCurrentWeek = useMemo(() => {
    const todayMondayIso = toIsoDateString(getMondayOfWeek(new Date()));
    return toIsoDateString(currentWeekMonday) === todayMondayIso;
  }, [currentWeekMonday]);

  const panelTaskCount = useMemo(() => {
    const reusable = tasks.filter((t) => t.taskType === 'reusable').length;
    const pendingSingle = tasks.filter(
      (t) =>
        t.taskType === 'single' &&
        t.status === 'pending' &&
        t.schedules.length === 0
    ).length;
    return reusable + pendingSingle;
  }, [tasks]);

  const handleOpenCreateModal = () => {
    setEditingTask(null);
    setIsTaskModalOpen(true);
  };

  const handleOpenEditTaskModal = (task: Task) => {
    setEditingTask(task);
    setIsTaskModalOpen(true);
  };

  const handleOpenEditScheduleModal = (
    schedule: TaskScheduleInstance,
    parentTask?: Task
  ) => {
    const resolvedParent =
      parentTask ?? tasks.find((t) => t.id === schedule.taskId);
    setScheduleModalTarget({
      mode: 'edit',
      schedule,
      parentTask: resolvedParent,
    });
  };

  const handleOpenQuickScheduleModal = (task: Task) => {
    const defaultDate = isCurrentWeek
      ? toIsoDateString(new Date())
      : weekDays[0]?.isoDate ?? toIsoDateString(new Date());
    setScheduleModalTarget({
      mode: 'create',
      task,
      initialDate: defaultDate,
    });
  };

  const handleConfirmDelete = async (target: DeleteTarget) => {
    if (target.kind === 'task') {
      await deleteTask(target.task.id);
    } else {
      await deleteScheduleInstance(target.schedule);
    }
    setDeleteTarget(null);
  };

  return (
    <div className="flex h-dvh w-screen overflow-hidden bg-[#F6F7FA] text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        tasks={tasks}
        allSchedules={allSchedules}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <Header
          activeSection={activeSection}
          weekRangeLabel={weekRangeLabel}
          isCurrentWeek={isCurrentWeek}
          isSyncing={isMutating}
          panelTaskCount={panelTaskCount}
          onPrevWeek={() => setCurrentWeekMonday((prev) => addDays(prev, -7))}
          onNextWeek={() => setCurrentWeekMonday((prev) => addDays(prev, 7))}
          onTodayWeek={() => setCurrentWeekMonday(getMondayOfWeek(new Date()))}
          onOpenNewTask={handleOpenCreateModal}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onOpenMobileTasksPanel={() => setIsMobileTasksPanelOpen(true)}
        />

        <main className="flex flex-1 flex-col min-h-0 overflow-hidden">
          {isLoading ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
              <p className="text-xs font-medium">Cargando tu agenda...</p>
            </div>
          ) : loadError ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <div className="max-w-md w-full rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-card">
                <AlertCircle className="mx-auto h-7 w-7 text-rose-500" />
                <h2 className="mt-2.5 text-sm font-bold text-slate-900">
                  No se pudo conectar con el servidor
                </h2>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  {loadError}
                </p>
                <button
                  type="button"
                  onClick={() => void refreshTasks()}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Reintentar
                </button>
              </div>
            </div>
          ) : activeSection === 'planner' ? (
            <WeeklyPlanner
              weekDays={weekDays}
              tasks={tasks}
              schedules={allSchedules}
              isMobilePanelOpen={isMobileTasksPanelOpen}
              onCloseMobilePanel={() => setIsMobileTasksPanelOpen(false)}
              onCreateTask={createTask}
              onCreateScheduleInstance={createScheduleInstance}
              onUpdateScheduleInstance={updateScheduleInstance}
              onToggleScheduleStatus={(s) => void toggleScheduleStatus(s)}
              onToggleTaskStatus={(t) => void toggleTaskStatus(t)}
              onQuickScheduleTask={handleOpenQuickScheduleModal}
              onEditTask={handleOpenEditTaskModal}
              onEditSchedule={(s) => handleOpenEditScheduleModal(s)}
              onDeleteTask={(task) => setDeleteTarget({ kind: 'task', task })}
              onDeleteSchedule={(schedule) =>
                setDeleteTarget({ kind: 'schedule', schedule })
              }
              onDropScheduleToPool={(schedule) =>
                void deleteScheduleInstance(schedule)
              }
            />
          ) : (
            <TaskListView
              tasks={tasks}
              allSchedules={allSchedules}
              onToggleTaskStatus={(t) => void toggleTaskStatus(t)}
              onToggleScheduleStatus={(s) => void toggleScheduleStatus(s)}
              onEditTask={handleOpenEditTaskModal}
              onEditSchedule={handleOpenEditScheduleModal}
              onScheduleTask={handleOpenQuickScheduleModal}
              onDeleteTask={(task) => setDeleteTarget({ kind: 'task', task })}
              onDeleteSchedule={(schedule) =>
                setDeleteTarget({ kind: 'schedule', schedule })
              }
              onOpenNewTask={handleOpenCreateModal}
            />
          )}
        </main>
      </div>

      <TaskFormModal
        isOpen={isTaskModalOpen}
        editingTask={editingTask}
        isSubmitting={isMutating}
        onClose={() => setIsTaskModalOpen(false)}
        onCreate={async (payload) => {
          const created = await createTask(payload);
          const firstSchedule = created.schedules[0];
          if (firstSchedule?.scheduledDate) {
            setCurrentWeekMonday(
              getMondayOfWeek(parseIsoDateLocal(firstSchedule.scheduledDate))
            );
          }
        }}
        onUpdate={async (id, payload) => {
          await updateTask(id, payload);
        }}
      />

      <ScheduleInstanceModal
        target={scheduleModalTarget}
        isSubmitting={isMutating}
        onClose={() => setScheduleModalTarget(null)}
        onCreateSchedule={async (taskId, payload) => {
          const created = await createScheduleInstance(taskId, payload);
          setCurrentWeekMonday(
            getMondayOfWeek(parseIsoDateLocal(created.scheduledDate))
          );
        }}
        onUpdateSchedule={async (scheduleId, payload) => {
          await updateScheduleInstance(scheduleId, payload);
        }}
        onDeleteSchedule={(schedule) =>
          setDeleteTarget({ kind: 'schedule', schedule })
        }
        onEditOriginalTask={handleOpenEditTaskModal}
      />

      <DeleteConfirmModal
        target={deleteTarget}
        isDeleting={isMutating}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
