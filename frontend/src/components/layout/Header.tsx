import {
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Loader2,
  Menu,
  Plus,
} from 'lucide-react';
import logoIcon from '../../assets/logo-icon.png';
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
    <header className="bg-cream/95 backdrop-blur-md border-b border-sand px-3 sm:px-5 lg:px-6 py-3 shrink-0 z-30">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sand bg-white text-espresso hover:bg-peachTint shadow-softPanel"
            aria-label="Abrir menú lateral"
          >
            <Menu className="h-4 w-4" />
          </button>

          <img
            src={logoIcon}
            alt="Planifica"
            className="lg:hidden h-7 w-7 shrink-0 object-contain"
          />

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-base sm:text-xl text-espresso tracking-tight truncate">
                {activeSection === 'planner'
                  ? 'Planificador semanal'
                  : activeSection === 'tasks'
                    ? 'Lista de tareas'
                    : 'Configuración'}
              </h1>
              {isSyncing && activeSection !== 'settings' && (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-peachTint border border-solar/20 px-2.5 py-0.5 text-[11px] font-bold text-solar">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Guardando
                </span>
              )}
            </div>
            {activeSection === 'planner' && (
              <p className="text-[11px] sm:text-xs text-taupe font-semibold truncate">
                {weekRangeLabel}
              </p>
            )}
            {activeSection === 'settings' && (
              <p className="text-[11px] sm:text-xs text-taupe font-semibold truncate">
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
                  className="flex items-center rounded-xl border border-sand bg-white p-1 shadow-softPanel"
                >
                  <button
                    type="button"
                    onClick={onPrevWeek}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-taupe hover:bg-cream hover:text-solar"
                    title="Semana anterior"
                    aria-label="Semana anterior"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <span
                    data-testid="week-nav-label"
                    className={`min-w-[8.5rem] px-3 py-1 text-center text-xs font-bold tabular-nums select-none ${
                      isCurrentWeek ? 'text-espresso' : 'text-solar'
                    }`}
                  >
                    {isCurrentWeek ? 'Semana actual' : weekRangeLabel}
                  </span>

                  <button
                    type="button"
                    onClick={onNextWeek}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-taupe hover:bg-cream hover:text-solar"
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
                    className="inline-flex h-9 items-center rounded-full border border-solar/30 bg-peachTint px-3.5 text-xs font-bold text-solar shadow-softPanel hover:bg-solar hover:text-white transition-colors"
                    title="Volver a la semana actual"
                  >
                    Hoy
                  </button>
                )}
              </div>

              {/* Botón rápido para abrir el panel de tareas disponibles en móvil y tablet */}
              <button
                type="button"
                onClick={onOpenMobileTasksPanel}
                className="lg:hidden inline-flex h-9 items-center gap-1.5 rounded-xl border border-sand bg-peachTint px-2.5 text-xs font-bold text-solar hover:bg-solar hover:text-white shadow-softPanel"
                aria-label="Abrir tareas disponibles"
              >
                <ListChecks className="h-4 w-4" />
                <span className="hidden xs:inline">Tareas</span>
                {panelTaskCount > 0 && (
                  <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-solar tabular-nums">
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
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-solar px-3.5 sm:px-4 text-xs sm:text-[13px] font-bold text-white shadow-warmBtn hover:bg-solarDark hover:-translate-y-0.5 active:translate-y-0 transition-all"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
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
            className="flex flex-1 items-center justify-between rounded-xl border border-sand bg-white p-0.5 shadow-softPanel"
          >
            <button
              type="button"
              onClick={onPrevWeek}
              className="inline-flex h-8 w-9 items-center justify-center rounded-lg text-taupe hover:bg-cream hover:text-solar"
              aria-label="Semana anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span
              className={`px-2 py-1 text-xs font-bold tabular-nums text-center truncate ${
                isCurrentWeek ? 'text-espresso' : 'text-solar'
              }`}
            >
              {isCurrentWeek ? 'Semana actual' : weekRangeLabel}
            </span>

            <button
              type="button"
              onClick={onNextWeek}
              className="inline-flex h-8 w-9 items-center justify-center rounded-lg text-taupe hover:bg-cream hover:text-solar"
              aria-label="Semana siguiente"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {!isCurrentWeek && (
            <button
              type="button"
              onClick={onTodayWeek}
              className="inline-flex h-9 shrink-0 items-center rounded-full border border-solar/30 bg-peachTint px-3 text-xs font-bold text-solar hover:bg-solar hover:text-white"
            >
              Hoy
            </button>
          )}
        </div>
      )}
    </header>
  );
}
