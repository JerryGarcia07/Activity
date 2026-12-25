import { CSSProperties, FormEvent, useEffect, useRef, useState } from 'react';

interface LandingPageProps {
  onNavigate: (path: '/login' | '/register') => void;
}

type DemoDay = 'MAR' | 'MIE' | 'JUE';

interface DemoTask {
  id: number;
  day: DemoDay;
  title: string;
  time: string;
  done: boolean;
  bg: string;
  text: string;
}

interface ConfettiPiece {
  id: number;
  left: string;
  backgroundColor: string;
  tx: string;
  ty: string;
}

const DEMO_PALETTE = [
  { bg: '#FF5A26', text: '#FFFDF9' },
  { bg: '#FF74A4', text: '#FFFDF9' },
  { bg: '#FFB26B', text: '#2A1B18' },
  { bg: '#E85D75', text: '#FFFDF9' },
] as const;

const CONFETTI_COLORS = [
  '#FF5A26',
  '#FF74A4',
  '#FFB26B',
  '#2A1B18',
  '#34D399',
] as const;

const INITIAL_DEMO_TASKS: DemoTask[] = [
  {
    id: 1,
    day: 'MAR',
    title: 'Trabajar',
    time: '08:00–12:00',
    done: true,
    bg: '#FF5A26',
    text: '#FFFDF9',
  },
  {
    id: 2,
    day: 'MAR',
    title: 'Ejercicio',
    time: '17:00–18:00',
    done: true,
    bg: '#FF74A4',
    text: '#FFFDF9',
  },
  {
    id: 3,
    day: 'MIE',
    title: 'Inglés',
    time: '10:00–11:30',
    done: false,
    bg: '#FFB26B',
    text: '#2A1B18',
  },
  {
    id: 4,
    day: 'JUE',
    title: 'Lectura',
    time: '19:00–20:00',
    done: true,
    bg: '#E85D75',
    text: '#FFFDF9',
  },
];

export function LandingPage({ onNavigate }: LandingPageProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const prevPercentRef = useRef<number>(75);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [tasks, setTasks] = useState<DemoTask[]>(INITIAL_DEMO_TASKS);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);

  // Modal de demo interactiva "+ Nueva tarea" dentro de la vista previa
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDay, setNewTaskDay] = useState<DemoDay>('MIE');
  const [newTaskTime, setNewTaskTime] = useState('15:00–16:00');

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.done).length;
  const progressPercent =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const progressMessage =
    progressPercent === 100
      ? '🎉 ¡Increíble! Completaste el 100% de tu semana.'
      : progressPercent >= 50
        ? '¡Vas muy bien! Cada tarea completada te acerca a tu meta.'
        : '¡Buen comienzo! Haz clic en tus tareas para avanzar.';

  // Disparar confeti al llegar al 100%
  useEffect(() => {
    if (progressPercent === 100 && prevPercentRef.current < 100) {
      const batchId = Date.now();
      const pieces: ConfettiPiece[] = Array.from({ length: 26 }, (_, i) => ({
        id: batchId + i,
        left: `${45 + Math.random() * 10}%`,
        backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        tx: `${(Math.random() - 0.5) * 260}px`,
        ty: `${(Math.random() - 0.2) * 200}px`,
      }));
      setConfetti(pieces);

      const cleanup = window.setTimeout(() => {
        setConfetti([]);
      }, 1150);

      prevPercentRef.current = progressPercent;
      return () => window.clearTimeout(cleanup);
    }

    prevPercentRef.current = progressPercent;
    return undefined;
  }, [progressPercent]);

  // Enfocar input cuando abre el modal demo
  useEffect(() => {
    if (!isTaskModalOpen) return;
    const timer = window.setTimeout(() => {
      titleInputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [isTaskModalOpen]);

  // Cerrar menú móvil con tecla Escape
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMenuOpen]);

  // Animaciones Reveal al hacer scroll
  useEffect(() => {
    const container = rootRef.current;
    if (!container) return;

    const elements = container.querySelectorAll('.landing-reveal');
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.12 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const toggleDemoTask = (id: number) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const handleAddDemoTask = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;

    const color = DEMO_PALETTE[tasks.length % DEMO_PALETTE.length];
    setTasks((prev) => [
      ...prev,
      {
        id: Date.now(),
        day: newTaskDay,
        title: trimmed,
        time: newTaskTime.trim() || '16:00–17:00',
        done: false,
        bg: color.bg,
        text: color.text,
      },
    ]);

    setNewTaskTitle('');
    setNewTaskDay('MIE');
    setNewTaskTime('15:00–16:00');
    setIsTaskModalOpen(false);
  };

  const handleMobileNavNavigate = (path: '/login' | '/register') => {
    setIsMobileMenuOpen(false);
    onNavigate(path);
  };

  const renderDayTasks = (day: DemoDay) =>
    tasks
      .filter((t) => t.day === day)
      .map((task) => (
        <button
          key={task.id}
          type="button"
          onClick={() => toggleDemoTask(task.id)}
          style={{ backgroundColor: task.bg, color: task.text }}
          className={`landing-task-card w-full text-left p-2.5 rounded-xl shadow-sm cursor-pointer ${
            task.done ? 'opacity-100' : 'opacity-85 ring-2 ring-dashed ring-espresso/20'
          }`}
        >
          <div className="flex items-start gap-1.5">
            <span
              className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold shrink-0 ${
                task.done ? 'bg-white/25' : 'border border-current opacity-60'
              }`}
            >
              {task.done ? '✓' : ''}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-extrabold leading-tight truncate">
                {task.title}
              </div>
              <div className="text-[10px] font-semibold opacity-85 mt-0.5">
                {task.time}
              </div>
            </div>
          </div>
        </button>
      ));

  return (
    <div
      ref={rootRef}
      className="min-h-dvh bg-cream text-espresso font-jakarta antialiased overflow-x-clip selection:bg-pinkPop/30 selection:text-espresso"
    >
      {/* =========================================================
           NAVBAR FIJA Y LIMPIA
      ========================================================= */}
      <header className="fixed inset-x-0 top-0 z-40 bg-cream/95 backdrop-blur-md border-b border-espresso/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo */}
            <a href="#vista-previa" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-2xl bg-solar text-surface flex items-center justify-center shadow-pill group-hover:scale-105 transition-transform">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  viewBox="0 0 24 24"
                >
                  <rect x="3" y="4" width="18" height="18" rx="4" />
                  <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
                  <path
                    d="M9 15l2 2 4-4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span className="font-display text-xl tracking-tight text-solar">
                PLANIFICA
              </span>
            </a>

            {/* Navegación Desktop */}
            <nav
              className="hidden md:flex items-center gap-8 text-sm font-semibold text-cocoa"
              aria-label="Secciones de la página"
            >
              <a
                href="#beneficios"
                className="hover:text-solar transition-colors"
              >
                Beneficios
              </a>
              <a
                href="#como-funciona"
                className="hover:text-solar transition-colors"
              >
                Cómo funciona
              </a>
              <a
                href="#vista-previa"
                className="hover:text-solar transition-colors"
              >
                Vista previa
              </a>
            </nav>

            {/* Acciones Desktop */}
            <div className="hidden md:flex items-center gap-4">
              <button
                type="button"
                data-testid="landing-nav-login"
                onClick={() => onNavigate('/login')}
                className="text-sm font-bold text-espresso hover:text-solar transition-colors px-3 py-2"
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                data-testid="landing-nav-register"
                onClick={() => onNavigate('/register')}
                className="inline-flex items-center gap-2.5 bg-solar hover:bg-solarDark text-surface text-sm font-bold pl-5 pr-2 py-2 rounded-full shadow-pill transition-all hover:-translate-y-0.5"
              >
                <span>Crear cuenta gratis</span>
                <span className="w-7 h-7 rounded-full bg-surface/20 flex items-center justify-center">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 12h14m-6-6 6 6-6 6"
                    />
                  </svg>
                </span>
              </button>
            </div>

            {/* Botón Menú Móvil */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2.5 rounded-xl bg-peach text-espresso hover:bg-solar hover:text-surface transition-colors"
              aria-label={isMobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="landing-mobile-menu"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 7h16M4 12h16M4 17h16"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Menú Móvil Desplegable (montado en overlay para evitar saltos del Hero) */}
        <div
          id="landing-mobile-menu"
          aria-hidden={!isMobileMenuOpen}
          data-open={isMobileMenuOpen ? 'true' : 'false'}
          className={`landing-mobile-menu md:hidden absolute inset-x-0 top-full bg-surface border-b border-espresso/10 shadow-warm-soft ${
            isMobileMenuOpen ? 'is-open' : ''
          }`}
        >
          <div className="overflow-hidden">
            <div className="px-4 pt-3 pb-6 space-y-3">
              <a
                href="#beneficios"
                tabIndex={isMobileMenuOpen ? 0 : -1}
                onClick={() => setIsMobileMenuOpen(false)}
                style={{ '--stagger': '25ms' } as CSSProperties}
                className="landing-mobile-item block py-2 text-base font-semibold text-espresso hover:text-solar"
              >
                Beneficios
              </a>
              <a
                href="#como-funciona"
                tabIndex={isMobileMenuOpen ? 0 : -1}
                onClick={() => setIsMobileMenuOpen(false)}
                style={{ '--stagger': '55ms' } as CSSProperties}
                className="landing-mobile-item block py-2 text-base font-semibold text-espresso hover:text-solar"
              >
                Cómo funciona
              </a>
              <a
                href="#vista-previa"
                tabIndex={isMobileMenuOpen ? 0 : -1}
                onClick={() => setIsMobileMenuOpen(false)}
                style={{ '--stagger': '85ms' } as CSSProperties}
                className="landing-mobile-item block py-2 text-base font-semibold text-espresso hover:text-solar"
              >
                Vista previa
              </a>
              <div className="pt-3 border-t border-espresso/10 flex flex-col gap-3">
                <button
                  type="button"
                  tabIndex={isMobileMenuOpen ? 0 : -1}
                  onClick={() => handleMobileNavNavigate('/login')}
                  style={{ '--stagger': '115ms' } as CSSProperties}
                  className="landing-mobile-item w-full py-3 rounded-full border-2 border-espresso/15 font-bold text-espresso hover:bg-peach/60"
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  tabIndex={isMobileMenuOpen ? 0 : -1}
                  onClick={() => handleMobileNavNavigate('/register')}
                  style={{ '--stagger': '145ms' } as CSSProperties}
                  className="landing-mobile-item w-full py-3 rounded-full bg-solar hover:bg-solarDark text-surface font-bold shadow-pill"
                >
                  Crear cuenta gratis →
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="pt-20">
        {/* =========================================================
             HERO SECTION (ASIMÉTRICO, EDITORIAL E INTERACTIVO)
        ========================================================= */}
        <section
          id="vista-previa"
          className="relative scroll-mt-20 pt-10 pb-20 lg:pt-20 lg:pb-28 overflow-hidden"
        >
          {/* Decoraciones SVG de fondo (Blobs y Asteriscos) */}
          <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-peach/70 blur-3xl" />
          <div className="pointer-events-none absolute top-10 right-0 w-[420px] h-[420px] rounded-full bg-pinkPop/25 blur-3xl" />

          {/* Asterisco rosa flotante izquierdo */}
          <svg
            className="pointer-events-none hidden xl:block absolute top-6 left-4 2xl:left-12 w-12 h-12 text-pinkPop landing-animate-float"
            viewBox="0 0 100 100"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M43 5h14v32l23-23 10 10-23 23h32v14H67l23 23-10 10-23-23v32H43V67L20 90 10 80l23-23H1V43h32L10 20 20 10l23 23V5z" />
          </svg>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Columna Izquierda: Copy Editorial */}
              <div className="lg:col-span-6 space-y-7 relative">
                {/* Pill Badge */}
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface border border-solar/20 shadow-warm-soft text-xs sm:text-sm font-bold text-solar">
                  <span className="text-pinkPop text-base leading-none">✦</span>
                  <span>Planificación semanal visual</span>
                </div>

                {/* Titular Gigante + Script */}
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.03] tracking-tight text-espresso uppercase">
                  Organiza tu semana, reduce el estrés y
                  <span className="block font-script normal-case text-5xl sm:text-6xl lg:text-[4.5rem] font-bold text-pinkPop -mt-1 sm:-mt-2 drop-shadow-sm">
                    cumple tus metas
                  </span>
                </h1>

                {/* Subtítulo */}
                <p className="text-base sm:text-lg text-cocoa leading-relaxed max-w-xl">
                  Planificar visualmente por días y horas te ayuda a recuperar
                  el control de tu tiempo, enfocarte en lo que realmente importa
                  y avanzar sin olvidar tus pendientes.
                </p>

                {/* Botones CTA */}
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <button
                    type="button"
                    data-testid="landing-hero-cta"
                    onClick={() => onNavigate('/register')}
                    className="inline-flex items-center gap-3 bg-solar hover:bg-solarDark text-surface font-bold text-base pl-7 pr-2.5 py-2.5 rounded-full shadow-pill transition-all hover:-translate-y-0.5"
                  >
                    <span>Empezar gratis</span>
                    <span className="w-9 h-9 rounded-full bg-surface/20 flex items-center justify-center">
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 12h14m-6-6 6 6-6 6"
                        />
                      </svg>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('/login')}
                    className="inline-flex items-center gap-2 bg-surface hover:bg-peach text-espresso font-bold text-base px-7 py-3.5 rounded-full border-2 border-espresso/15 transition-colors"
                  >
                    <span>Ya tengo cuenta</span>
                  </button>
                </div>

                {/* Micro-beneficios */}
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm font-semibold text-cocoa">
                  <span className="inline-flex items-center gap-1.5">
                    <svg
                      className="w-4 h-4 text-solar"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    100% gratuito
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <svg
                      className="w-4 h-4 text-pinkPop"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    Drag &amp; Drop intuitivo
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <svg
                      className="w-4 h-4 text-solar"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    Sincronizado en tu cuenta
                  </span>
                </div>
              </div>

              {/* Columna Derecha: Mockup Interactivo del Planificador */}
              <div className="lg:col-span-6 relative">
                {/* Forma orgánica rosa/durazno detrás del mockup */}
                <div className="pointer-events-none absolute -inset-4 sm:-inset-6 rounded-[44px] bg-gradient-to-tr from-pinkPop/40 via-peach to-apricot/40 -rotate-2" />

                {/* Badge circular estilo sello "ENFOQUE CON PROPÓSITO" */}
                <div className="hidden sm:flex absolute -top-16 -right-6 z-20 w-20 h-20 rounded-full bg-blush border-2 border-surface shadow-warm-soft flex-col items-center justify-center text-center p-1.5 rotate-6">
                  <span className="text-solar text-[10px] leading-none mb-0.5">✦</span>
                  <span className="font-display text-[8px] leading-tight text-espresso uppercase tracking-wider">
                    Enfoque
                    <br />
                    con
                    <br />
                    propósito
                  </span>
                  <span className="text-pinkPop text-[10px] leading-none mt-0.5">
                    ✦
                  </span>
                </div>

                {/* Tarjeta del Planificador Semanal */}
                <div className="relative z-10 bg-surface rounded-[28px] p-5 sm:p-6 shadow-warm border border-espresso/10 overflow-hidden">
                  {/* Contenedor de confeti */}
                  <div className="pointer-events-none absolute inset-0 overflow-hidden z-30">
                    {confetti.map((piece) => (
                      <div
                        key={piece.id}
                        className="landing-confetti-piece"
                        style={
                          {
                            left: piece.left,
                            top: '25%',
                            backgroundColor: piece.backgroundColor,
                            '--tx': piece.tx,
                            '--ty': piece.ty,
                          } as CSSProperties
                        }
                      />
                    ))}
                  </div>

                  {/* Header del Planificador */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-espresso/10">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-solar text-surface flex items-center justify-center shrink-0">
                        <svg
                          className="w-5 h-5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          viewBox="0 0 24 24"
                        >
                          <rect x="3" y="4" width="18" height="18" rx="3" />
                          <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
                        </svg>
                      </div>
                      <div>
                        <h2 className="font-bold text-espresso text-base leading-tight">
                          Planificador semanal
                        </h2>
                        <p className="text-xs font-medium text-cocoa">
                          21 – 27 dic 2026
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1.5 rounded-full bg-peach text-espresso text-xs font-bold">
                        Semana actual
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsTaskModalOpen(true)}
                        className="px-3.5 py-1.5 rounded-full bg-solar hover:bg-solarDark text-surface text-xs font-bold shadow-sm transition-colors cursor-pointer"
                      >
                        + Nueva tarea
                      </button>
                    </div>
                  </div>

                  {/* Barra de Progreso Interactiva */}
                  <div className="my-4 p-4 rounded-2xl bg-cream border border-espresso/5">
                    <div className="flex items-center justify-between text-xs sm:text-sm font-bold mb-2">
                      <span className="text-espresso">
                        Progreso semanal: {completedTasks} de {totalTasks} tareas
                        completadas
                      </span>
                      <span className="text-solar font-extrabold tabular-nums">
                        {progressPercent}%
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-peach overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-solar to-pinkPop transition-all duration-500 ease-out"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <p className="text-xs text-cocoa mt-2 font-medium">
                      {progressMessage}
                    </p>
                  </div>

                  {/* Cuadrícula de 4 días */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-left">
                    {/* LUN 21 (Cerrado) */}
                    <div className="rounded-2xl landing-striped-closed border border-espresso/10 p-2.5 flex flex-col min-h-[210px]">
                      <div className="text-center pb-2 mb-2 border-b border-espresso/10">
                        <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-cocoa uppercase">
                          <span>LUN</span>
                          <span className="px-1.5 py-0.5 rounded-full bg-espresso/10 text-[9px]">
                            🔒 Cerrado
                          </span>
                        </div>
                        <div className="font-extrabold text-sm text-espresso mt-0.5">
                          21
                        </div>
                      </div>
                      <div className="space-y-2 flex-1">
                        <div className="p-2.5 rounded-xl bg-[#3D231C] text-surface shadow-sm opacity-90">
                          <div className="flex items-center gap-1.5 text-xs font-bold">
                            <span className="w-4 h-4 rounded bg-emerald-500 text-white flex items-center justify-center text-[10px]">
                              ✓
                            </span>
                            <span>Revisión</span>
                          </div>
                          <span className="inline-block mt-1.5 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-extrabold uppercase tracking-wider">
                            HECHO
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* MAR 22 (HOY) */}
                    <div className="rounded-2xl bg-peach/50 border-2 border-solar/30 p-2.5 flex flex-col min-h-[210px] relative">
                      <div className="text-center pb-2 mb-2 border-b border-solar/15">
                        <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-solar uppercase">
                          <span>MAR</span>
                          <span className="px-1.5 py-0.5 rounded-full bg-solar text-surface text-[9px]">
                            HOY
                          </span>
                        </div>
                        <div className="w-6 h-6 mx-auto mt-0.5 rounded-full bg-solar text-surface font-extrabold text-xs flex items-center justify-center">
                          22
                        </div>
                      </div>
                      <div className="space-y-2 flex-1 relative">
                        {renderDayTasks('MAR')}
                      </div>
                      {/* Línea indicadora de hora actual */}
                      <div className="pointer-events-none flex items-center gap-1 my-1">
                        <span className="w-2 h-2 rounded-full bg-solar" />
                        <div className="h-0.5 flex-1 bg-solar/70 rounded-full" />
                      </div>
                    </div>

                    {/* MIÉ 23 */}
                    <div className="rounded-2xl bg-cream/70 border border-espresso/10 p-2.5 flex flex-col min-h-[210px]">
                      <div className="text-center pb-2 mb-2 border-b border-espresso/10">
                        <div className="text-[10px] font-bold text-cocoa uppercase">
                          MIÉ
                        </div>
                        <div className="font-extrabold text-sm text-espresso mt-0.5">
                          23
                        </div>
                      </div>
                      <div className="space-y-2 flex-1">
                        {renderDayTasks('MIE')}
                      </div>
                    </div>

                    {/* JUE 24 */}
                    <div className="rounded-2xl bg-cream/70 border border-espresso/10 p-2.5 flex flex-col min-h-[210px]">
                      <div className="text-center pb-2 mb-2 border-b border-espresso/10">
                        <div className="text-[10px] font-bold text-cocoa uppercase">
                          JUE
                        </div>
                        <div className="font-extrabold text-sm text-espresso mt-0.5">
                          24
                        </div>
                      </div>
                      <div className="space-y-2 flex-1">
                        {renderDayTasks('JUE')}
                      </div>
                    </div>
                  </div>

                  {/* Nota de interactividad */}
                  <p className="mt-3 text-center text-[11px] font-semibold text-cocoa/80">
                    💡 Haz clic en cualquier tarea de Mar, Mié o Jue para
                    marcarla o desmarcarla en vivo.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
             SECCIÓN BENEFICIOS (BLOQUE EDITORIAL NARANJA SOLAR)
        ========================================================= */}
        <section id="beneficios" className="scroll-mt-20 py-10 sm:py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="landing-reveal relative bg-solar rounded-[32px] sm:rounded-[40px] p-7 sm:p-12 lg:p-14 shadow-warm overflow-hidden">
              {/* Asterisco rosa flotante en esquina superior derecha */}
              <svg
                className="pointer-events-none absolute -top-8 -right-8 w-36 h-36 text-pinkPop/90 landing-animate-spin-slow"
                viewBox="0 0 100 100"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M43 5h14v32l23-23 10 10-23 23h32v14H67l23 23-10 10-23-23v32H43V67L20 90 10 80l23-23H1V43h32L10 20 20 10l23 23V5z" />
              </svg>

              {/* Encabezado blanco */}
              <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
                <div className="max-w-2xl">
                  <span className="inline-block px-3.5 py-1 rounded-full bg-surface/20 text-surface text-xs font-extrabold uppercase tracking-widest mb-3">
                    Beneficios
                  </span>
                  <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] leading-tight text-surface uppercase">
                    ¿Por qué es importante organizar tus días?
                  </h2>
                </div>
                <p className="text-surface/90 text-base sm:text-lg max-w-md font-medium">
                  Una semana planificada convierte tareas dispersas en avances
                  medibles y tranquilos.
                </p>
              </div>

              {/* Grid de 4 Tarjetas en Blanco Crema */}
              <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {/* Tarjeta 1 */}
                <article className="group bg-surface rounded-3xl p-6 flex flex-col justify-between shadow-warm-soft hover:-translate-y-1.5 transition-all duration-300">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-12 h-12 rounded-2xl bg-blush text-pinkPop flex items-center justify-center">
                        <svg
                          className="w-6 h-6"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 3a7 7 0 0 0-7 7c0 2.38 1.19 4.47 3 5.74V17a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-1.26c1.81-1.27 3-3.36 3-5.74a7 7 0 0 0-7-7z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M9 21h6"
                          />
                        </svg>
                      </div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-cocoa/70">
                        Calma
                      </span>
                    </div>
                    <h3 className="font-extrabold text-lg text-espresso mb-2">
                      Menos estrés mental
                    </h3>
                    <p className="text-sm text-cocoa leading-relaxed">
                      Saca los pendientes de tu cabeza y pásalos a un horario
                      visual claro para descansar con tranquilidad.
                    </p>
                  </div>
                  <div className="mt-6 flex justify-end">
                    <span className="w-9 h-9 rounded-full bg-cream text-solar group-hover:bg-solar group-hover:text-surface flex items-center justify-center transition-colors">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M7 17L17 7M7 7h10v10"
                        />
                      </svg>
                    </span>
                  </div>
                </article>

                {/* Tarjeta 2 */}
                <article className="group bg-surface rounded-3xl p-6 flex flex-col justify-between shadow-warm-soft hover:-translate-y-1.5 transition-all duration-300">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-12 h-12 rounded-2xl bg-peach text-solar flex items-center justify-center">
                        <svg
                          className="w-6 h-6"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          viewBox="0 0 24 24"
                        >
                          <circle cx="12" cy="12" r="9" />
                          <circle cx="12" cy="12" r="5" />
                          <circle cx="12" cy="12" r="1.5" fill="currentColor" />
                        </svg>
                      </div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-cocoa/70">
                        Foco
                      </span>
                    </div>
                    <h3 className="font-extrabold text-lg text-espresso mb-2">
                      Más enfoque y productividad
                    </h3>
                    <p className="text-sm text-cocoa leading-relaxed">
                      Dedica bloques de tiempo reales a lo que importa y evita la
                      sensación de estar ocupado sin avanzar.
                    </p>
                  </div>
                  <div className="mt-6 flex justify-end">
                    <span className="w-9 h-9 rounded-full bg-cream text-solar group-hover:bg-solar group-hover:text-surface flex items-center justify-center transition-colors">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M7 17L17 7M7 7h10v10"
                        />
                      </svg>
                    </span>
                  </div>
                </article>

                {/* Tarjeta 3 */}
                <article className="group bg-surface rounded-3xl p-6 flex flex-col justify-between shadow-warm-soft hover:-translate-y-1.5 transition-all duration-300">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-12 h-12 rounded-2xl bg-apricot/30 text-solarDark flex items-center justify-center">
                        <svg
                          className="w-6 h-6"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M3 17l6-6 4 4 8-8"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M14 7h7v7"
                          />
                        </svg>
                      </div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-cocoa/70">
                        Progreso
                      </span>
                    </div>
                    <h3 className="font-extrabold text-lg text-espresso mb-2">
                      Claridad de tu avance
                    </h3>
                    <p className="text-sm text-cocoa leading-relaxed">
                      Ver tu barra de progreso semanal subir con cada tarea
                      completada te motiva a terminar lo que empezaste.
                    </p>
                  </div>
                  <div className="mt-6 flex justify-end">
                    <span className="w-9 h-9 rounded-full bg-cream text-solar group-hover:bg-solar group-hover:text-surface flex items-center justify-center transition-colors">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M7 17L17 7M7 7h10v10"
                        />
                      </svg>
                    </span>
                  </div>
                </article>

                {/* Tarjeta 4 */}
                <article className="group bg-surface rounded-3xl p-6 flex flex-col justify-between shadow-warm-soft hover:-translate-y-1.5 transition-all duration-300">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-12 h-12 rounded-2xl bg-cream border border-espresso/10 text-espresso flex items-center justify-center">
                        <svg
                          className="w-6 h-6"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M9 12l2 2 4-4"
                          />
                        </svg>
                      </div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-cocoa/70">
                        Registro
                      </span>
                    </div>
                    <h3 className="font-extrabold text-lg text-espresso mb-2">
                      Historial confiable
                    </h3>
                    <p className="text-sm text-cocoa leading-relaxed">
                      Los días cerrados quedan bloqueados automáticamente para
                      medir con honestidad tus avances reales.
                    </p>
                  </div>
                  <div className="mt-6 flex justify-end">
                    <span className="w-9 h-9 rounded-full bg-cream text-solar group-hover:bg-solar group-hover:text-surface flex items-center justify-center transition-colors">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M7 17L17 7M7 7h10v10"
                        />
                      </svg>
                    </span>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
             SECCIÓN CÓMO FUNCIONA + MÉTRICAS BENTO
        ========================================================= */}
        <section
          id="como-funciona"
          className="scroll-mt-20 py-16 sm:py-24 px-4 sm:px-6 lg:px-8 relative"
        >
          <div className="max-w-7xl mx-auto">
            {/* Encabezado */}
            <div className="landing-reveal text-center max-w-2xl mx-auto mb-14">
              <span className="inline-block px-4 py-1.5 rounded-full bg-blush text-pinkPop text-xs font-extrabold uppercase tracking-widest mb-3">
                Cómo funciona
              </span>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl text-espresso uppercase leading-tight">
                Cómo funciona
                <span className="font-script normal-case text-5xl sm:text-6xl text-solar font-bold ml-1">
                  Planifica
                </span>
              </h2>
              <p className="text-cocoa text-base sm:text-lg mt-3">
                Tres pasos simples para pasar de pendientes sueltos a una semana
                bajo control.
              </p>
            </div>

            {/* Grid de 3 Pasos Editoriales */}
            <div className="landing-reveal grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              {/* Paso 01 */}
              <div className="bg-surface rounded-[28px] p-7 sm:p-8 border border-espresso/10 shadow-warm-soft flex flex-col justify-between hover:-translate-y-1 transition-transform">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-peach text-solar flex items-center justify-center">
                      <svg
                        className="w-6 h-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 5v14M5 12h14"
                        />
                      </svg>
                    </div>
                    <span className="font-display text-4xl text-solar/25">
                      01
                    </span>
                  </div>
                  <h3 className="font-extrabold text-xl text-espresso mb-2.5">
                    Crea tus tareas
                  </h3>
                  <p className="text-sm sm:text-base text-cocoa leading-relaxed">
                    Registra tareas únicas o reutilizables. Cada una recibe
                    automáticamente un color sólido diferente para distinguirla
                    al instante.
                  </p>
                </div>
              </div>

              {/* Paso 02 */}
              <div className="bg-blush/70 rounded-[28px] p-7 sm:p-8 border border-pinkPop/20 shadow-warm-soft flex flex-col justify-between hover:-translate-y-1 transition-transform">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-surface text-pinkPop flex items-center justify-center shadow-sm">
                      <svg
                        className="w-6 h-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        viewBox="0 0 24 24"
                      >
                        <circle cx="9" cy="6" r="1.5" fill="currentColor" />
                        <circle cx="15" cy="6" r="1.5" fill="currentColor" />
                        <circle cx="9" cy="12" r="1.5" fill="currentColor" />
                        <circle cx="15" cy="12" r="1.5" fill="currentColor" />
                        <circle cx="9" cy="18" r="1.5" fill="currentColor" />
                        <circle cx="15" cy="18" r="1.5" fill="currentColor" />
                      </svg>
                    </div>
                    <span className="font-display text-4xl text-pinkPop/35">
                      02
                    </span>
                  </div>
                  <h3 className="font-extrabold text-xl text-espresso mb-2.5">
                    Arrastra y suelta
                  </h3>
                  <p className="text-sm sm:text-base text-cocoa leading-relaxed">
                    Coloca cada tarea en el día y horario que prefieras en
                    intervalos precisos de 30 minutos con total fluidez.
                  </p>
                </div>
              </div>

              {/* Paso 03 */}
              <div className="bg-peach/80 rounded-[28px] p-7 sm:p-8 border border-apricot/30 shadow-warm-soft flex flex-col justify-between hover:-translate-y-1 transition-transform">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-surface text-solar flex items-center justify-center shadow-sm">
                      <svg
                        className="w-6 h-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"
                        />
                      </svg>
                    </div>
                    <span className="font-display text-4xl text-solar/25">
                      03
                    </span>
                  </div>
                  <h3 className="font-extrabold text-xl text-espresso mb-2.5">
                    Completa y celebra
                  </h3>
                  <p className="text-sm sm:text-base text-cocoa leading-relaxed">
                    Marca tus bloques terminados y celebra al alcanzar el 100% de
                    tu progreso semanal con claridad real.
                  </p>
                </div>
              </div>
            </div>

            {/* Franja Bento de Métricas Clave */}
            <div className="landing-reveal grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-3xl bg-peach p-6 text-center sm:text-left">
                <div className="font-display text-3xl sm:text-4xl text-solar">
                  30 min
                </div>
                <div className="text-xs sm:text-sm font-bold text-espresso/80 mt-1 uppercase tracking-wide">
                  Intervalos precisos
                </div>
              </div>
              <div className="rounded-3xl bg-pinkPop text-surface p-6 text-center sm:text-left">
                <div className="font-display text-3xl sm:text-4xl">100%</div>
                <div className="text-xs sm:text-sm font-bold text-surface/90 mt-1 uppercase tracking-wide">
                  Gratis para empezar
                </div>
              </div>
              <div className="rounded-3xl bg-blush p-6 text-center sm:text-left">
                <div className="font-display text-3xl sm:text-4xl text-pinkPop">
                  7 días
                </div>
                <div className="text-xs sm:text-sm font-bold text-espresso/80 mt-1 uppercase tracking-wide">
                  Vista semanal clara
                </div>
              </div>
              <div className="rounded-3xl bg-apricot p-6 text-center sm:text-left">
                <div className="font-display text-3xl sm:text-4xl text-espresso">
                  0
                </div>
                <div className="text-xs sm:text-sm font-bold text-espresso/80 mt-1 uppercase tracking-wide">
                  Distracciones innecesarias
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
             CTA FINAL (ESTILO "LET'S BUILD" EDITORIAL)
        ========================================================= */}
        <section className="py-10 sm:py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="landing-reveal bg-surface rounded-[36px] p-7 sm:p-12 border border-espresso/10 shadow-warm-soft grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative overflow-hidden">
              {/* Izquierda: Tipografía gigante + Sol estilizado */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center gap-4">
                  <h2 className="font-display text-3xl sm:text-5xl text-solar uppercase leading-[1.02]">
                    Empieza a organizar
                    <span className="block font-script normal-case text-5xl sm:text-6xl text-espresso font-bold -mt-1">
                      tu semana hoy
                    </span>
                  </h2>
                  {/* Sol estilizado en naranja coral */}
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-solar text-surface flex items-center justify-center shadow-pill shrink-0 landing-animate-spin-slow">
                    <svg
                      className="w-10 h-10 sm:w-12 sm:h-12"
                      viewBox="0 0 64 64"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <circle cx="32" cy="32" r="11" />
                      <path
                        d="M32 6v10M32 48v10M6 32h10M48 32h10M13.6 13.6l7.1 7.1M43.3 43.3l7.1 7.1M50.4 13.6l-7.1 7.1M20.7 43.3l-7.1 7.1"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>
                <p className="text-cocoa text-base sm:text-lg max-w-xl">
                  Crea tu cuenta gratis en segundos o entra con tu cuenta de
                  Google y toma el control de tu agenda.
                </p>
              </div>

              {/* Derecha: Tarjeta destacada en Rosa Vibrante */}
              <div className="lg:col-span-5 bg-pinkPop rounded-[28px] p-7 sm:p-8 text-surface shadow-warm space-y-5 relative">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-widest text-surface/80">
                    ¿Listo para empezar?
                  </span>
                  <h3 className="font-bold text-xl sm:text-2xl mt-1">
                    Tu semana ordenada en menos de 1 minuto.
                  </h3>
                </div>

                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('/register')}
                    className="w-full inline-flex items-center justify-between bg-solar hover:bg-solarDark text-surface font-bold text-base px-6 py-3.5 rounded-full shadow-md transition-all hover:-translate-y-0.5"
                  >
                    <span>Crear cuenta gratis</span>
                    <span className="w-7 h-7 rounded-full bg-surface/20 flex items-center justify-center">
                      →
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('/login')}
                    className="w-full inline-flex items-center justify-center gap-3 bg-surface hover:bg-cream text-espresso font-bold text-sm sm:text-base px-6 py-3.5 rounded-full shadow-sm transition-colors"
                  >
                    {/* Ícono Google SVG */}
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                    </svg>
                    <span>Iniciar sesión con Google</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* =========================================================
           FOOTER MINIMALISTA Y COHERENTE
      ========================================================= */}
      <footer className="border-t border-espresso/10 mt-8 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-solar text-surface flex items-center justify-center">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                viewBox="0 0 24 24"
              >
                <rect x="3" y="4" width="18" height="18" rx="4" />
                <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
              </svg>
            </div>
            <span className="font-bold text-espresso">Planifica</span>
            <span className="text-cocoa/60">·</span>
            <span className="text-sm text-cocoa">Gestor semanal de tareas</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-sm font-semibold text-cocoa">
            <a href="#beneficios" className="hover:text-solar transition-colors">
              Beneficios
            </a>
            <a
              href="#como-funciona"
              className="hover:text-solar transition-colors"
            >
              Cómo funciona
            </a>
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="hover:text-solar transition-colors"
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/register')}
              className="text-solar hover:text-solarDark transition-colors"
            >
              Crear cuenta
            </button>
          </div>
        </div>
      </footer>

      {/* =========================================================
           MODAL: + NUEVA TAREA (DEMO INTERACTIVA DEL MOCKUP)
      ========================================================= */}
      {isTaskModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-task-modal-title"
          onClick={() => setIsTaskModalOpen(false)}
        >
          <div
            className="bg-surface rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-warm border border-espresso/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h3
                id="demo-task-modal-title"
                className="font-display text-xl text-espresso uppercase"
              >
                Nueva tarea
              </h3>
              <button
                type="button"
                onClick={() => setIsTaskModalOpen(false)}
                className="w-8 h-8 rounded-full bg-peach text-espresso hover:bg-solar hover:text-surface flex items-center justify-center font-bold transition-colors"
                aria-label="Cerrar modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddDemoTask} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-cocoa mb-1.5">
                  Nombre de la tarea
                </label>
                <input
                  ref={titleInputRef}
                  type="text"
                  required
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Ej. Estudiar diseño UI"
                  className="w-full px-4 py-3 rounded-2xl bg-cream border border-espresso/15 text-espresso font-medium focus:outline-none focus:border-solar"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-cocoa mb-1.5">
                    Día
                  </label>
                  <select
                    value={newTaskDay}
                    onChange={(e) => setNewTaskDay(e.target.value as DemoDay)}
                    className="w-full px-4 py-3 rounded-2xl bg-cream border border-espresso/15 text-espresso font-medium focus:outline-none focus:border-solar"
                  >
                    <option value="MAR">Martes 22 (Hoy)</option>
                    <option value="MIE">Miércoles 23</option>
                    <option value="JUE">Jueves 24</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-cocoa mb-1.5">
                    Horario
                  </label>
                  <input
                    type="text"
                    required
                    value={newTaskTime}
                    onChange={(e) => setNewTaskTime(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-cream border border-espresso/15 text-espresso font-medium focus:outline-none focus:border-solar"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-solar hover:bg-solarDark text-surface font-bold shadow-pill transition-colors"
              >
                Agregar al planificador
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
