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
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200/80 px-3.5 py-5">
      <div>
        <div className="flex items-center justify-between px-2 mb-7">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25">
              <CalendarDays className="h-[18px] w-[18px]" />
            </div>
            <div>
              <span className="text-[15px] font-bold tracking-tight text-slate-900 block leading-none">
                Planifica
              </span>
              <span className="text-[11px] text-slate-400 font-medium mt-0.5 block">
                Agenda semanal
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Cerrar menú"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="px-2.5 mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
          Vistas
        </p>

        <nav className="space-y-1" aria-label="Navegación principal">
          <button
            type="button"
            onClick={() => handleSelect('planner')}
            className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all ${
              activeSection === 'planner'
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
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
            className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all ${
              activeSection === 'tasks'
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <ListTodo className="h-4 w-4" />
              Lista de tareas
            </span>
            {tasks.length > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                  activeSection === 'tasks'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tasks.length}
              </span>
            )}
          </button>
        </nav>
      </div>

      <div className="space-y-3">
        <div className="rounded-2xl bg-slate-50/90 border border-slate-200/70 p-3.5 space-y-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Resumen general
          </p>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-600">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                Sin programar
              </span>
              <span className="font-semibold text-slate-800 tabular-nums">
                {singlePendingCount}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-600">
                <Repeat2 className="h-3.5 w-3.5 text-indigo-500" />
                Reutilizables
              </span>
              <span className="font-semibold text-indigo-700 tabular-nums">
                {reusableCount}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-600">
                <Clock3 className="h-3.5 w-3.5 text-sky-500" />
                Programadas
              </span>
              <span className="font-semibold text-slate-800 tabular-nums">
                {scheduledCount}
              </span>
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-slate-200/70">
              <span className="flex items-center gap-2 text-slate-600">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Completadas
              </span>
              <span className="font-semibold text-emerald-600 tabular-nums">
                {completedCount}
              </span>
            </div>
          </div>
        </div>

        {/* Usuario conectado y botón discreto de cerrar sesión */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3 space-y-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            {user.avatarUrl && !avatarFailed ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                data-testid="sidebar-user-avatar"
                className="h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-indigo-100"
              />
            ) : (
              <div
                data-testid="sidebar-user-initials"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white uppercase"
              >
                {userInitials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p
                data-testid="sidebar-user-name"
                className="text-xs font-semibold text-slate-900 truncate"
                title={user.name}
              >
                {user.name}
              </p>
              <p
                className="text-[10.5px] text-slate-400 truncate"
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
              className={`w-full inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
                activeSection === 'settings'
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                  : 'border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300'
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
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-1.5 text-[11.5px] font-semibold text-indigo-700 hover:bg-indigo-100 hover:border-indigo-200 transition-colors"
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
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50/70 px-3 py-1.5 text-[11.5px] font-semibold text-slate-600 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 transition-colors"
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
      <aside className="hidden lg:block lg:w-56 xl:w-56 lg:shrink-0">
        {navContent}
      </aside>

      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden animate-fade-in">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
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
