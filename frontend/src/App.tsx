import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { AuthScreen } from './components/auth/AuthScreen';
import { AuthTransitionScreen } from './components/auth/AuthTransitionScreen';
import { ForgotPasswordPage } from './components/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './components/auth/ResetPasswordPage';
import { LandingPage } from './components/landing/LandingPage';
import { NotFound } from './components/common/NotFound';
import { SettingsView } from './components/settings/SettingsView';
import { OnboardingTour } from './components/tour/OnboardingTour';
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
import { useAuth } from './context/AuthContext';
import { useTasks } from './hooks/useTasks';
import { AuthUser } from './types/auth';
import { ActiveSection, Task, TaskScheduleInstance } from './types/task';
import {
  addDays,
  formatWeekRangeLabel,
  getMondayOfWeek,
  getWeekDays,
  isDateInPast,
  parseIsoDateLocal,
  toIsoDateString,
} from './utils/calendar';

type AppRoute =
  | '/'
  | '/login'
  | '/register'
  | '/forgot-password'
  | '/reset-password'
  | '/app'
  | '/settings'
  | '/404';

function normalizeRoute(pathname: string): AppRoute {
  const clean =
    pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (clean === '/') return '/';
  if (clean === '/login') return '/login';
  if (clean === '/register') return '/register';
  if (clean === '/forgot-password') return '/forgot-password';
  if (clean === '/reset-password') return '/reset-password';
  if (clean === '/settings') return '/settings';
  if (clean === '/app') return '/app';
  return '/404';
}

export function App() {
  const {
    user,
    isLoadingSession,
    justAuthenticated,
    clearJustAuthenticated,
    updateUser,
    completeTour,
    logout,
  } = useAuth();

  const [route, setRoute] = useState<AppRoute>(() =>
    normalizeRoute(window.location.pathname)
  );
  const [allowLandingForUser, setAllowLandingForUser] = useState(false);

  const navigate = useCallback((nextPath: AppRoute, replace = false) => {
    if (nextPath !== '/') {
      setAllowLandingForUser(false);
    }
    const current = window.location.pathname;
    if (current !== nextPath) {
      if (replace) {
        window.history.replaceState({}, '', nextPath);
      } else {
        window.history.pushState({}, '', nextPath);
      }
    }
    setRoute(nextPath);
    window.scrollTo({ top: 0 });
  }, []);

  const handleGoToLandingFromNotFound = useCallback(() => {
    setAllowLandingForUser(true);
    navigate('/');
  }, [navigate]);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Redirecciones automáticas según estado de autenticación (evitando parpadeo)
  useEffect(() => {
    if (isLoadingSession) return;
    // Mantener la ruta actual intacta en 404 y en el flujo de recuperación de contraseña
    if (
      route === '/404' ||
      route === '/forgot-password' ||
      route === '/reset-password'
    ) {
      return;
    }

    if (
      user &&
      route !== '/app' &&
      route !== '/settings' &&
      !(route === '/' && allowLandingForUser)
    ) {
      // Usar pushState tras autenticar para que el gestor de contraseñas de Chrome detecte la navegación al dashboard
      navigate('/app', !justAuthenticated);
    } else if (!user && (route === '/app' || route === '/settings')) {
      navigate('/login', true);
    } else if (!user && window.location.pathname !== route) {
      window.history.replaceState({}, '', route);
    }
  }, [
    user,
    isLoadingSession,
    route,
    allowLandingForUser,
    justAuthenticated,
    navigate,
  ]);

  const handleLogout = useCallback(() => {
    setAllowLandingForUser(false);
    logout();
    navigate('/login', true);
  }, [logout, navigate]);

  if (isLoadingSession) {
    return <AuthTransitionScreen message="Verificando sesión..." />;
  }

  if (route === '/forgot-password') {
    return (
      <ForgotPasswordPage onBackToLogin={() => navigate('/login')} />
    );
  }

  if (route === '/reset-password') {
    return (
      <ResetPasswordPage
        onGoToLogin={() => navigate('/login')}
        onRequestNewLink={() => navigate('/forgot-password')}
      />
    );
  }

  if (route === '/404') {
    return (
      <NotFound
        onNavigate={(path) => navigate(path)}
        onGoToLanding={handleGoToLandingFromNotFound}
      />
    );
  }

  if (!user) {
    if (route === '/login') {
      return (
        <AuthScreen
          initialMode="login"
          onModeChange={(nextMode) =>
            navigate(nextMode === 'login' ? '/login' : '/register', true)
          }
          onBackToLanding={() => navigate('/')}
          onForgotPassword={() => navigate('/forgot-password')}
        />
      );
    }
    if (route === '/register') {
      return (
        <AuthScreen
          initialMode="register"
          onModeChange={(nextMode) =>
            navigate(nextMode === 'login' ? '/login' : '/register', true)
          }
          onBackToLanding={() => navigate('/')}
          onForgotPassword={() => navigate('/forgot-password')}
        />
      );
    }
    return <LandingPage onNavigate={(path) => navigate(path)} />;
  }

  if (route === '/' && allowLandingForUser) {
    return <LandingPage onNavigate={(path) => navigate(path)} />;
  }

  return (
    <AuthenticatedPlannerApp
      user={user}
      route={route}
      onNavigate={navigate}
      justAuthenticated={justAuthenticated}
      onEntryComplete={clearJustAuthenticated}
      onUserUpdated={updateUser}
      onCompleteTour={completeTour}
      onLogout={handleLogout}
    />
  );
}

function AuthenticatedPlannerApp({
  user,
  route,
  onNavigate,
  justAuthenticated,
  onEntryComplete,
  onUserUpdated,
  onCompleteTour,
  onLogout,
}: {
  user: AuthUser;
  route: AppRoute;
  onNavigate: (nextPath: AppRoute, replace?: boolean) => void;
  justAuthenticated: boolean;
  onEntryComplete: () => void;
  onUserUpdated: (user: AuthUser) => void;
  onCompleteTour: () => Promise<void>;
  onLogout: () => void;
}) {
  const {
    tasks,
    allSchedules,
    isLoading,
    isMutating,
    loadError,
    toasts,
    pushToast,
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
  } = useTasks(user.id);

  const [activeSection, setActiveSection] = useState<ActiveSection>(() =>
    route === '/settings' ? 'settings' : 'planner'
  );

  // Mantener activeSection sincronizado con navegación del navegador (/app <-> /settings)
  useEffect(() => {
    if (route === '/settings') {
      setActiveSection('settings');
    } else if (route === '/app' && activeSection === 'settings') {
      setActiveSection('planner');
    }
  }, [route, activeSection]);

  const handleSelectSection = useCallback(
    (section: ActiveSection) => {
      setActiveSection(section);
      if (section === 'settings') {
        onNavigate('/settings');
      } else if (route !== '/app') {
        onNavigate('/app');
      }
    },
    [onNavigate, route]
  );
  const [currentWeekMonday, setCurrentWeekMonday] = useState<Date>(() =>
    getMondayOfWeek(new Date())
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileTasksPanelOpen, setIsMobileTasksPanelOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);

  // Controla la pantalla intermedia breve al iniciar sesión o registrarse
  const [showEntryOverlay, setShowEntryOverlay] = useState(justAuthenticated);
  const [isEntryOverlayExiting, setIsEntryOverlayExiting] = useState(false);
  const [minDelayPassed, setMinDelayPassed] = useState(!justAuthenticated);

  useEffect(() => {
    if (!justAuthenticated) return;
    setShowEntryOverlay(true);
    setIsEntryOverlayExiting(false);
    setMinDelayPassed(false);

    const minTimer = window.setTimeout(() => {
      setMinDelayPassed(true);
    }, 380);

    return () => {
      window.clearTimeout(minTimer);
    };
  }, [justAuthenticated]);

  useEffect(() => {
    if (!showEntryOverlay || !minDelayPassed || isLoading) return;
    setIsEntryOverlayExiting(true);

    const exitTimer = window.setTimeout(() => {
      setShowEntryOverlay(false);
      setIsEntryOverlayExiting(false);
      onEntryComplete();
    }, 240);

    return () => {
      window.clearTimeout(exitTimer);
    };
  }, [showEntryOverlay, minDelayPassed, isLoading, onEntryComplete]);

  useEffect(() => {
    if (!isLoggingOut) return;
    const logoutTimer = window.setTimeout(() => {
      onLogout();
    }, 220);

    return () => {
      window.clearTimeout(logoutTimer);
    };
  }, [isLoggingOut, onLogout]);

  const handleRequestLogout = () => {
    setIsTourOpen(false);
    setIsLoggingOut(true);
  };

  // Lanzar tutorial automáticamente ~400 ms tras finalizar la animación de entrada si el usuario aún no lo vio
  useEffect(() => {
    if (
      user.hasSeenTour ||
      showEntryOverlay ||
      isLoading ||
      isLoggingOut ||
      activeSection === 'settings' ||
      Boolean(loadError)
    ) {
      return;
    }

    const tourTimer = window.setTimeout(() => {
      setActiveSection('planner');
      setCurrentWeekMonday(getMondayOfWeek(new Date()));
      setIsTourOpen(true);
    }, 400);

    return () => {
      window.clearTimeout(tourTimer);
    };
  }, [
    user.hasSeenTour,
    showEntryOverlay,
    isLoading,
    isLoggingOut,
    activeSection,
    loadError,
  ]);

  const handleStartTourManually = () => {
    setActiveSection('planner');
    if (route !== '/app') {
      onNavigate('/app');
    }
    setCurrentWeekMonday(getMondayOfWeek(new Date()));
    setIsTourOpen(true);
  };

  const handleFinishTour = () => {
    setIsTourOpen(false);
    if (!user.hasSeenTour) {
      void onCompleteTour();
    }
  };

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [scheduleModalTarget, setScheduleModalTarget] =
    useState<ScheduleModalTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const [todayIso, setTodayIso] = useState<string>(() =>
    toIsoDateString(new Date())
  );

  // Actualizar la fecha local real si el usuario deja la pestaña abierta al pasar la medianoche
  useEffect(() => {
    const interval = window.setInterval(() => {
      const next = toIsoDateString(new Date());
      setTodayIso((prev) => (prev === next ? prev : next));
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const todayDate = useMemo(() => parseIsoDateLocal(todayIso), [todayIso]);

  const weekDays = useMemo(
    () => getWeekDays(currentWeekMonday, todayDate),
    [currentWeekMonday, todayDate]
  );

  const weekRangeLabel = useMemo(
    () => formatWeekRangeLabel(weekDays),
    [weekDays]
  );

  const isCurrentWeek = useMemo(() => {
    const todayMondayIso = toIsoDateString(getMondayOfWeek(todayDate));
    return toIsoDateString(currentWeekMonday) === todayMondayIso;
  }, [currentWeekMonday, todayDate]);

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
    const candidate = isCurrentWeek
      ? todayIso
      : weekDays[0]?.isoDate ?? todayIso;
    const defaultDate = isDateInPast(candidate, todayDate) ? todayIso : candidate;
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
    <>
      <div
        className={`flex h-dvh w-screen overflow-hidden bg-cream text-espresso ${
          isLoggingOut ? 'animate-view-exit' : 'animate-view-enter'
        }`}
      >
        <Sidebar
          activeSection={activeSection}
          onSelectSection={handleSelectSection}
          tasks={tasks}
          allSchedules={allSchedules}
          user={user}
          onStartTour={handleStartTourManually}
          onLogout={handleRequestLogout}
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
          {activeSection === 'settings' ? (
            <SettingsView
              user={user}
              onUserUpdated={onUserUpdated}
              onStartTour={handleStartTourManually}
              onAccountDeleted={onLogout}
              onNotify={pushToast}
            />
          ) : isLoading ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-taupe">
              <Loader2 className="h-6 w-6 animate-spin text-solar" />
              <p className="text-xs font-semibold">Cargando tu agenda...</p>
            </div>
          ) : loadError ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <div className="max-w-md w-full rounded-3xl border border-sand bg-white p-6 text-center shadow-warmCard">
                <AlertCircle className="mx-auto h-7 w-7 text-rose-500" />
                <h2 className="mt-2.5 text-sm font-extrabold text-espresso">
                  No se pudo conectar con el servidor
                </h2>
                <p className="mt-1 text-xs text-cocoa leading-relaxed">
                  {loadError}
                </p>
                <button
                  type="button"
                  onClick={() => void refreshTasks()}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-solar px-5 py-2 text-xs font-bold text-white shadow-warmBtn hover:bg-solarDark"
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
              onBlockedPastDrop={() =>
                pushToast(
                  'error',
                  'Este día ya terminó; no se pueden agregar más tareas.'
                )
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
        existingTasks={tasks}
        weekDays={weekDays}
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
        weekDays={weekDays}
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

      {showEntryOverlay && (
        <AuthTransitionScreen
          message="Cargando tu planificador..."
          isExiting={isEntryOverlayExiting}
          isOverlay
        />
      )}

      <OnboardingTour isOpen={isTourOpen} onComplete={handleFinishTour} />
    </>
  );
}
