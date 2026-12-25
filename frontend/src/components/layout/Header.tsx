import {
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Loader2,
  Menu,
  Plus,
} from 'lucide-react';
import { ActiveSection } from '../../types/task';

interface HeaderProps {
  activeSection: ActiveSection;
  weekRangeLabel: string;
  isCurrentWeek: boolean;
  isSyncing: boolean;
  panelTaskCount: number;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onTodayWeek: () => void;
  onOpenNewTask: () => void;
  onOpenMobileMenu: () => void;
  onOpenMobileTasksPanel: () => void;
}

export function Header({
  activeSection,
  weekRangeLabel,
  isCurrentWeek,
  isSyncing,
  panelTaskCount,
  onPrevWeek,
  onNextWeek,
  onTodayWeek,
  onOpenNewTask,
  onOpenMobileMenu,
  onOpenMobileTasksPanel,
}: HeaderProps) {
  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3 sm:px-5 lg:px-6 py-3 shrink-0 z-30">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 shadow-soft"
            aria-label="Abrir menú lateral"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-[15px] sm:text-lg font-bold text-slate-900 tracking-tight truncate">
                {activeSection === 'planner'
                  ? 'Planificador semanal'
                  : activeSection === 'tasks'
                    ? 'Lista de tareas'
                    : 'Configuración'}
              </h1>
              {isSyncing && activeSection !== 'settings' && (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-[11px] font-medium text-indigo-600">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Guardando
                </span>
              )}
            </div>
            {activeSection === 'planner' && (
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate">
                {weekRangeLabel}
              </p>
            )}
            {activeSection === 'settings' && (
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate">
                Administra tu perfil, seguridad y preferencias
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {activeSection === 'planner' && (
            <>
              {/* Navegación semanal dinámica en escritorio y tablet */}
              <div className="hidden sm:flex items-center gap-1.5">
                <div
                  data-tour="week-nav"
                  className="flex items-center rounded-xl border border-slate-200/90 bg-slate-50/80 p-0.5 shadow-soft"
                >
                  <button
                    type="button"
                    onClick={onPrevWeek}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-soft"
                    title="Semana anterior"
                    aria-label="Semana anterior"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <span
                    data-testid="week-nav-label"
                    className={`min-w-[8.5rem] px-3 py-1.5 text-center text-xs font-semibold tabular-nums select-none ${
                      isCurrentWeek ? 'text-slate-700' : 'text-indigo-700'
                    }`}
                  >
                    {isCurrentWeek ? 'Semana actual' : weekRangeLabel}
                  </span>

                  <button
                    type="button"
                    onClick={onNextWeek}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-soft"
                    title="Semana siguiente"
                    aria-label="Semana siguiente"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {!isCurrentWeek && (
                  <button
                    type="button"
                    onClick={onTodayWeek}
                    data-testid="week-today-button"
                    className="inline-flex h-9 items-center rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 shadow-soft hover:bg-indigo-100 hover:border-indigo-300"
                    title="Volver a la semana actual"
                  >
                    Hoy
                  </button>
                )}
              </div>

              {/* Botón rápido para abrir el panel de tareas pendientes/reutilizables en móvil y tablet */}
              <button
                type="button"
                onClick={onOpenMobileTasksPanel}
                className="lg:hidden inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-soft"
                aria-label="Abrir tareas disponibles"
              >
                <ListChecks className="h-4 w-4 text-indigo-600" />
                <span className="hidden xs:inline">Tareas</span>
                {panelTaskCount > 0 && (
                  <span className="rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 tabular-nums">
                    {panelTaskCount}
                  </span>
                )}
              </button>
            </>
          )}

          {activeSection !== 'settings' && (
            <button
              type="button"
              data-tour="new-task-btn"
              onClick={onOpenNewTask}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 sm:px-3.5 text-xs sm:text-[13px] font-semibold text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-700 active:scale-[0.98] transition-all"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Nueva tarea</span>
              <span className="sm:hidden">Nueva</span>
            </button>
          )}
        </div>
      </div>

      {/* Navegación semanal dedicada para pantallas móviles */}
      {activeSection === 'planner' && (
        <div className="mt-2.5 flex sm:hidden items-center gap-1.5">
          <div
            data-tour="week-nav"
            className="flex flex-1 items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/90 p-0.5"
          >
            <button
              type="button"
              onClick={onPrevWeek}
              className="inline-flex h-8 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-white"
              aria-label="Semana anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span
              className={`px-2 py-1 text-xs font-semibold tabular-nums text-center truncate ${
                isCurrentWeek ? 'text-slate-700' : 'text-indigo-700'
              }`}
            >
              {isCurrentWeek ? 'Semana actual' : weekRangeLabel}
            </span>

            <button
              type="button"
              onClick={onNextWeek}
              className="inline-flex h-8 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-white"
              aria-label="Semana siguiente"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {!isCurrentWeek && (
            <button
              type="button"
              onClick={onTodayWeek}
              className="inline-flex h-9 shrink-0 items-center rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              Hoy
            </button>
          )}
        </div>
      )}
    </header>
  );
}
