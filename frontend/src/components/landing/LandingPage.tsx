import {
  ArrowRight,
  Brain,
  CalendarDays,
  Check,
  GripVertical,
  Lock,
  Repeat2,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';

interface LandingPageProps {
  onNavigate: (path: '/login' | '/register') => void;
}

const BENEFITS = [
  {
    icon: Brain,
    iconBg: 'bg-indigo-100 text-indigo-600',
    title: 'Menos estrés mental',
    description:
      'Saca los pendientes de tu cabeza y pásalos a un horario visual claro para descansar con tranquilidad.',
  },
  {
    icon: Target,
    iconBg: 'bg-violet-100 text-violet-600',
    title: 'Más enfoque y productividad',
    description:
      'Dedica bloques de tiempo reales a lo que importa y evita la sensación de estar ocupado sin avanzar.',
  },
  {
    icon: TrendingUp,
    iconBg: 'bg-emerald-100 text-emerald-600',
    title: 'Claridad de tu avance',
    description:
      'Ver tu barra de progreso semanal subir con cada tarea completada te motiva a terminar lo que empezaste.',
  },
  {
    icon: ShieldCheck,
    iconBg: 'bg-slate-200 text-slate-700',
    title: 'Historial confiable',
    description:
      'Los días cerrados quedan bloqueados automáticamente para medir con honestidad tus avances reales.',
  },
] as const;

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: Repeat2,
    title: 'Crea tus tareas',
    description:
      'Registra tareas únicas o reutilizables. Cada una recibe automáticamente un color sólido diferente.',
  },
  {
    step: '02',
    icon: GripVertical,
    title: 'Arrastra y suelta',
    description:
      'Coloca cada tarea en el día y horario que prefieras en intervalos precisos de 30 minutos.',
  },
  {
    step: '03',
    icon: Trophy,
    title: 'Completa y celebra',
    description:
      'Marca tus bloques terminados y celebra al alcanzar el 100% de tu progreso semanal.',
  },
] as const;

function PlannerPreviewMockup() {
  return (
    <div
      aria-label="Vista previa visual de Planifica"
      className="relative mx-auto w-full max-w-xl rounded-3xl border border-slate-200/90 bg-white p-3.5 sm:p-4 shadow-float"
    >
      {/* Barra superior estilo ventana */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
            <CalendarDays className="h-3.5 w-3.5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900 leading-none">
              Planificador semanal
            </p>
            <p className="text-[10px] text-slate-400 font-medium mt-0.5">
              21 – 27 dic 2026
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="hidden sm:inline-flex rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600">
            Semana actual
          </span>
          <span className="inline-flex rounded-lg bg-indigo-600 px-2 py-1 text-[10px] font-semibold text-white">
            + Nueva tarea
          </span>
        </div>
      </div>

      {/* Mini barra de progreso semanal */}
      <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2 shadow-soft mb-3">
        <div className="flex items-center justify-between gap-2 text-[10.5px]">
          <span className="font-semibold text-slate-700 truncate">
            Progreso semanal: 3 de 4 tareas completadas
          </span>
          <span className="font-bold text-emerald-600 tabular-nums shrink-0">
            75%
          </span>
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500 transition-all duration-700" />
        </div>
        <p className="mt-1 text-[9.5px] font-medium text-slate-500">
          ¡Vas muy bien! Cada tarea completada te acerca a tu meta.
        </p>
      </div>

      {/* Mini cuadrícula: pasado plomo rayado | hoy índigo | futuro blanco */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90">
        {/* Cabecera de 4 días */}
        <div className="grid grid-cols-4 divide-x divide-slate-200/80 border-b border-slate-200/80">
          <div className="bg-closed-pattern border-t-4 border-t-slate-400/50 px-1.5 py-2 text-center">
            <div className="flex items-center justify-center gap-0.5">
              <span className="text-[9.5px] font-bold uppercase text-slate-600">
                Lun
              </span>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-300/90 px-1 py-px text-[8px] font-bold text-slate-700">
                <Lock className="h-2 w-2" />
                Cerrado
              </span>
            </div>
            <span className="mt-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-slate-600 tabular-nums">
              21
            </span>
          </div>

          <div className="bg-indigo-100/85 border-t-4 border-t-indigo-600 border-x-2 border-x-indigo-200 px-1.5 py-2 text-center">
            <div className="flex items-center justify-center gap-0.5">
              <span className="text-[9.5px] font-bold uppercase text-indigo-800">
                Mar
              </span>
              <span className="rounded-full bg-indigo-600 px-1.5 py-px text-[8px] font-bold uppercase text-white">
                Hoy
              </span>
            </div>
            <span className="mt-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white ring-2 ring-indigo-300/80 tabular-nums">
              22
            </span>
          </div>

          <div className="bg-white border-t-4 border-t-transparent px-1.5 py-2 text-center">
            <span className="block text-[9.5px] font-bold uppercase text-slate-500">
              Mié
            </span>
            <span className="mt-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-slate-800 tabular-nums">
              23
            </span>
          </div>

          <div className="bg-white border-t-4 border-t-transparent px-1.5 py-2 text-center">
            <span className="block text-[9.5px] font-bold uppercase text-slate-500">
              Jue
            </span>
            <span className="mt-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-slate-800 tabular-nums">
              24
            </span>
          </div>
        </div>

        {/* Filas horarias simuladas */}
        <div className="grid grid-cols-4 divide-x divide-slate-200/80 h-52">
          {/* LUN - Pasado cerrado */}
          <div className="bg-closed-pattern relative p-1.5">
            <div className="mt-3 rounded-lg border border-[#2E2C59] bg-[#3D3B72] px-1.5 py-1.5 text-white shadow-sm">
              <div className="flex items-center gap-1">
                <span className="flex h-3 w-3 shrink-0 items-center justify-center rounded bg-emerald-500">
                  <Check className="h-2 w-2 text-white stroke-[3]" />
                </span>
                <span className="text-[9.5px] font-semibold line-through truncate">
                  Revisión
                </span>
              </div>
              <span className="mt-1 inline-block rounded bg-emerald-600 px-1 py-px text-[7.5px] font-bold uppercase">
                Hecho
              </span>
            </div>
          </div>

          {/* MAR - HOY */}
          <div className="bg-indigo-50/70 border-x-2 border-indigo-200 relative p-1.5">
            {/* Línea de hora actual */}
            <div className="absolute inset-x-0 top-[44%] flex items-center z-10 pointer-events-none">
              <span className="h-2 w-2 -ml-1 rounded-full bg-indigo-600 ring-2 ring-white" />
              <span className="flex-1 h-[2px] bg-indigo-600" />
            </div>

            <div className="mt-1 rounded-lg border border-[#3730A3] bg-[#4F46E5] px-1.5 py-2 text-white shadow-sm">
              <div className="flex items-center gap-1">
                <span className="flex h-3 w-3 shrink-0 items-center justify-center rounded bg-emerald-500">
                  <Check className="h-2 w-2 text-white stroke-[3]" />
                </span>
                <span className="text-[9.5px] font-semibold truncate">
                  Trabajar
                </span>
              </div>
              <p className="mt-0.5 text-[8.5px] text-slate-100 tabular-nums">
                08:00–12:00
              </p>
            </div>

            <div className="mt-7 rounded-lg border border-[#047857] bg-[#059669] px-1.5 py-1.5 text-white shadow-sm">
              <p className="text-[9.5px] font-semibold truncate">Ejercicio</p>
              <p className="text-[8.5px] text-slate-100 tabular-nums">
                17:00–18:00
              </p>
            </div>
          </div>

          {/* MIÉ - Futuro blanco */}
          <div className="bg-white relative p-1.5">
            <div className="mt-8 rounded-lg border border-[#BE185D] bg-[#DB2777] px-1.5 py-2 text-white shadow-sm">
              <div className="flex items-center gap-1">
                <Repeat2 className="h-2.5 w-2.5 shrink-0" />
                <span className="text-[9.5px] font-semibold truncate">
                  Inglés
                </span>
              </div>
              <p className="mt-0.5 text-[8.5px] text-slate-100 tabular-nums">
                10:00–11:30
              </p>
            </div>
          </div>

          {/* JUE - Futuro blanco */}
          <div className="bg-white relative p-1.5">
            <div className="mt-16 rounded-lg border border-[#B45309] bg-[#D97706] px-1.5 py-2 text-white shadow-sm">
              <div className="flex items-center gap-1">
                <span className="flex h-3 w-3 shrink-0 items-center justify-center rounded bg-emerald-500">
                  <Check className="h-2 w-2 text-white stroke-[3]" />
                </span>
                <span className="text-[9.5px] font-semibold truncate">
                  Lectura
                </span>
              </div>
              <p className="mt-0.5 text-[8.5px] text-slate-100 tabular-nums">
                19:00–20:00
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  return (
    <div className="min-h-dvh bg-[#F6F7FA] text-slate-900 flex flex-col">
      {/* Navbar superior limpia (sticky) */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 h-16">
          <a
            href="#inicio"
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25 group-hover:shadow-indigo-500/35 transition-shadow">
              <CalendarDays className="h-[18px] w-[18px]" />
            </div>
            <span className="text-[16px] font-bold tracking-tight text-slate-900">
              Planifica
            </span>
          </a>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            aria-label="Secciones de la página"
          >
            <a href="#beneficios" className="hover:text-indigo-600">
              Beneficios
            </a>
            <a href="#como-funciona" className="hover:text-indigo-600">
              Cómo funciona
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              data-testid="landing-nav-login"
              onClick={() => onNavigate('/login')}
              className="rounded-xl px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              data-testid="landing-nav-register"
              onClick={() => onNavigate('/register')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-700 active:scale-[0.98] transition-all"
            >
              <span className="hidden sm:inline">Crear cuenta gratis</span>
              <span className="sm:hidden">Empezar</span>
            </button>
          </div>
        </div>
      </header>

      <main id="inicio" className="flex-1">
        {/* Hero principal */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-12 pb-16 sm:pt-16 sm:pb-24 lg:pt-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 animate-view-enter text-center lg:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 mb-5">
                <Sparkles className="h-3.5 w-3.5" />
                Planificación semanal visual
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                Organiza tu semana, reduce el estrés y{' '}
                <span className="text-indigo-600">cumple tus metas</span>
              </h1>

              <p className="mt-5 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Planificar visualmente por días y horas te ayuda a recuperar el
                control de tu tiempo, enfocarte en lo que realmente importa y
                avanzar sin olvidar tus pendientes.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3">
                <button
                  type="button"
                  data-testid="landing-hero-cta"
                  onClick={() => onNavigate('/register')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 hover:bg-indigo-700 active:scale-[0.98] transition-all"
                >
                  Empezar gratis
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-soft hover:bg-slate-50 hover:border-slate-400"
                >
                  Ya tengo cuenta
                </button>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  100% gratuito
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Drag &amp; Drop intuitivo
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Sincronizado en tu cuenta
                </span>
              </div>
            </div>

            <div
              className="lg:col-span-6 animate-view-enter"
              style={{ animationDelay: '90ms' }}
            >
              <PlannerPreviewMockup />
            </div>
          </div>
        </section>

        {/* Sección: Beneficios */}
        <section
          id="beneficios"
          className="border-y border-slate-200/80 bg-white py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mx-auto text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                Beneficios
              </span>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                ¿Por qué es importante organizar tus días?
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-500">
                Una semana planificada convierte tareas dispersas en avances
                medibles y tranquilos.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {BENEFITS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-slate-200/90 bg-[#F6F7FA]/60 p-5 hover:bg-white hover:border-indigo-200 hover:shadow-card transition-all duration-200"
                  >
                    <div
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${item.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-sm font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Sección: Cómo funciona */}
        <section id="como-funciona" className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mx-auto text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                Cómo funciona
              </span>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Cómo funciona Planifica
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-500">
                Tres pasos simples para pasar de pendientes sueltos a una semana
                bajo control.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="relative rounded-2xl border border-slate-200/90 bg-white p-6 shadow-soft hover:shadow-card transition-all duration-200"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-2xl font-extrabold text-slate-200 tabular-nums">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Banner final CTA */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 px-6 py-12 sm:px-12 sm:py-14 text-center text-white shadow-float">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Empieza a organizar tu semana hoy
            </h2>
            <p className="mt-3 text-sm sm:text-base text-indigo-100 max-w-xl mx-auto">
              Crea tu cuenta gratis en segundos o entra con tu cuenta de Google
              y toma el control de tu agenda.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/register')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-sm hover:bg-indigo-50 active:scale-[0.98] transition-all"
              >
                Crear cuenta gratis
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="inline-flex items-center justify-center rounded-xl border border-indigo-300/60 bg-indigo-500/30 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500/50 transition-all"
              >
                Iniciar sesión con Google
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer simple */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex flex-col sm:flex-row max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
              <CalendarDays className="h-3.5 w-3.5" />
            </div>
            <span className="text-sm font-bold text-slate-900">Planifica</span>
            <span className="text-xs text-slate-400">
              · Gestor semanal de tareas
            </span>
          </div>

          <div className="flex items-center gap-5 text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="hover:text-indigo-600"
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/register')}
              className="hover:text-indigo-600"
            >
              Crear cuenta
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
