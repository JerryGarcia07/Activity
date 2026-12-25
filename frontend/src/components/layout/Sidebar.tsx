import { useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  HelpCircle,
  ListTodo,
  LogOut,
  Repeat2,
  Settings,
  X,
} from 'lucide-react';
import { AuthUser } from '../../types/auth';
import { ActiveSection, Task, TaskScheduleInstance } from '../../types/task';

interface SidebarProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  tasks: Task[];
  allSchedules: TaskScheduleInstance[];
  user: AuthUser;
  onStartTour: () => void;
  onLogout: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  tasks,
  allSchedules,
  user,
  onStartTour,
  onLogout,
  isMobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user.avatarUrl]);

  const userInitials = (() => {
    const parts = user.name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
  })();

  const singlePendingCount = tasks.filter(
    (t) =>
      t.taskType === 'single' &&
      t.status === 'pending' &&
      t.schedules.length === 0
  ).length;
  const reusableCount = tasks.filter((t) => t.taskType === 'reusable').length;
  const scheduledCount = allSchedules.length;
  const completedCount =
    allSchedules.filter((s) => s.status === 'completed').length +
    tasks.filter(
      (t) =>
        t.taskType === 'single' &&
        t.schedules.length === 0 &&
        t.status === 'completed'
    ).length;

  const handleSelect = (section: ActiveSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-softCream border-r border-sand px-3.5 py-5">
      <div>
        <div className="flex items-center justify-between px-1.5 mb-7">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-solar to-pinkPop text-white shadow-warmBtn shrink-0">
              <CalendarDays className="h-[18px] w-[18px]" />
            </div>
            <div>
              <span className="font-display text-[17px] tracking-tight text-espresso block leading-none">
                Planifica
              </span>
              <span className="text-[11px] text-muted font-medium mt-0.5 block">
                Agenda semanal
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden rounded-xl p-1.5 text-muted hover:bg-peachTint hover:text-espresso"
            aria-label="Cerrar menú"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="px-2.5 mb-2 text-[10px] font-extrabold uppercase tracking-widest text-muted">
          Vistas
        </p>

        <nav className="space-y-1.5" aria-label="Navegación principal">
          <button
            type="button"
            onClick={() => handleSelect('planner')}
            className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] transition-all ${
              activeSection === 'planner'
                ? 'bg-solar text-white font-bold shadow-warmBtn'
                : 'text-taupe font-semibold hover:bg-peachTint/70 hover:text-espresso'
            }`}
          >
            <span className="flex items-center gap-2 whitespace-nowrap">
              <CalendarDays className="h-4 w-4 shrink-0" />
              Planificador semanal
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelect('tasks')}
            className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] transition-all ${
              activeSection === 'tasks'
                ? 'bg-solar text-white font-bold shadow-warmBtn'
                : 'text-taupe font-semibold hover:bg-peachTint/70 hover:text-espresso'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <ListTodo className="h-4 w-4" />
              Lista de tareas
            </span>
            {tasks.length > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                  activeSection === 'tasks'
                    ? 'bg-white/25 text-white'
                    : 'bg-creamTrack text-taupe'
                }`}
              >
                {tasks.length}
              </span>
            )}
          </button>
        </nav>
      </div>

      <div className="space-y-3">
        <div className="rounded-2xl bg-white border border-sand p-3.5 shadow-softPanel space-y-2.5">
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-muted">
            Resumen general
          </p>
          <div className="space-y-2 text-xs font-semibold">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-taupe">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                Sin programar
              </span>
              <span className="font-extrabold text-espresso tabular-nums">
                {singlePendingCount}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-taupe">
                <Repeat2 className="h-3.5 w-3.5 text-reusablePink" />
                Reutilizables
              </span>
              <span className="font-extrabold text-reusablePink tabular-nums">
                {reusableCount}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-taupe">
                <Clock3 className="h-3.5 w-3.5 text-solar" />
                Programadas
              </span>
              <span className="font-extrabold text-solar tabular-nums">
                {scheduledCount}
              </span>
            </div>

            <div className="flex items-center justify-between pt-1.5 border-t border-sandLight">
              <span className="flex items-center gap-2 text-taupe">
                <CheckCircle2 className="h-3.5 w-3.5 text-emeraldDone" />
                Completadas
              </span>
              <span className="font-extrabold text-emeraldDone tabular-nums">
                {completedCount}
              </span>
            </div>
          </div>
        </div>

        {/* Usuario conectado y acciones */}
        <div className="rounded-2xl border border-sand bg-white p-3 shadow-softPanel space-y-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            {user.avatarUrl && !avatarFailed ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                data-testid="sidebar-user-avatar"
                className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-peachTint"
              />
            ) : (
              <div
                data-testid="sidebar-user-initials"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-solar to-pinkPop text-[11px] font-extrabold text-white uppercase"
              >
                {userInitials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p
                data-testid="sidebar-user-name"
                className="text-xs font-extrabold text-espresso truncate"
                title={user.name}
              >
                {user.name}
              </p>
              <p
                className="text-[10.5px] text-muted truncate"
                title={user.email}
              >
                {user.email}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              data-testid="sidebar-settings-button"
              onClick={() => handleSelect('settings')}
              className={`w-full inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11.5px] font-bold transition-colors ${
                activeSection === 'settings'
                  ? 'border-solar bg-solar text-white shadow-sm'
                  : 'border-sand bg-softCream text-espresso hover:bg-peachTint hover:border-solar/30'
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              Configuración
            </button>

            <button
              type="button"
              data-testid="replay-tour-button"
              onClick={() => {
                onCloseMobile();
                onStartTour();
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-pinkPop/30 bg-pinkTint/70 px-3 py-1.5 text-[11.5px] font-bold text-reusablePink hover:bg-pinkTint transition-colors"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Ver tutorial
            </button>

            <button
              type="button"
              data-testid="logout-button"
              onClick={() => {
                onCloseMobile();
                onLogout();
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-sand bg-softCream px-3 py-1.5 text-[11.5px] font-bold text-taupe hover:bg-pinkTint hover:border-pinkPop/40 hover:text-reusablePink transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-60 xl:w-[244px] lg:shrink-0">
        {navContent}
      </aside>

      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden animate-fade-in">
          <div
            className="fixed inset-0 bg-espresso/40 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
