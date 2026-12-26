import { ArrowLeft, CalendarDays, Compass, Home } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface NotFoundProps {
  onNavigate: (path: '/' | '/app') => void;
  onGoToLanding: () => void;
}

export function NotFound({ onNavigate, onGoToLanding }: NotFoundProps) {
  const { user } = useAuth();
  const isAuthenticated = Boolean(user);

  const handleGoBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      onNavigate('/');
    }
  };

  return (
    <div className="relative min-h-dvh w-full bg-cream text-espresso flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden">
      {/* Blobs orgánicos cálidos de fondo */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-28 -left-24 w-96 h-96 rounded-full bg-peachTint/90 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-24 -right-24 w-[420px] h-[420px] rounded-full bg-pinkTint/90 blur-3xl"
      />

      {/* Acentos starburst sutiles */}
      <svg
        aria-hidden="true"
        className="pointer-events-none hidden sm:block fixed top-16 right-16 w-12 h-12 text-pinkPop/60 landing-animate-float"
        viewBox="0 0 100 100"
        fill="currentColor"
      >
        <path d="M44 4h12v32l23-23 8 8-23 23h32v12H64l23 23-8 8-23-23v32H44V64L21 87l-8-8 23-23H4V44h32L13 21l8-8 23 23V4z" />
      </svg>
      <svg
        aria-hidden="true"
        className="pointer-events-none hidden sm:block fixed bottom-24 left-14 w-9 h-9 text-solar/45 landing-animate-float"
        style={{ animationDelay: '-3s' }}
        viewBox="0 0 100 100"
        fill="currentColor"
      >
        <path d="M44 4h12v32l23-23 8 8-23 23h32v12H64l23 23-8 8-23-23v32H44V64L21 87l-8-8 23-23H4V44h32L13 21l8-8 23 23V4z" />
      </svg>

      <div className="relative z-10 w-full max-w-md animate-view-enter">
        {/* Marca Planifica */}
        <div className="flex items-center justify-center gap-2.5 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-solar to-pinkPop text-white shadow-warmBtn">
            <CalendarDays className="h-5 w-5" />
          </div>
          <span className="font-display text-xl tracking-tight text-espresso">
            Planifica
          </span>
        </div>

        {/* Tarjeta centrada */}
        <div className="rounded-3xl bg-white border border-sand p-7 sm:p-9 shadow-warmCard text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-peachTint text-solar border border-solar/15 mb-5">
            <Compass className="h-8 w-8" />
          </div>

          <p
            data-testid="not-found-code"
            className="font-display text-6xl sm:text-7xl leading-none tracking-tight text-solar"
          >
            404
          </p>

          <h1 className="mt-3 font-display text-xl sm:text-2xl text-espresso tracking-tight">
            Página no encontrada
          </h1>

          <p className="mt-2.5 text-sm text-cocoa leading-relaxed">
            La ruta que buscas no existe o fue movida.{' '}
            <span className="font-script text-xl font-bold text-pinkPop">
              ¡Volvamos al orden!
            </span>
          </p>

          <div className="mt-7 flex flex-col gap-2.5">
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  data-testid="not-found-primary-cta"
                  onClick={() => onNavigate('/app')}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-solar px-5 py-3 text-sm font-bold text-white shadow-warmBtn hover:bg-solarDark hover:-translate-y-0.5 active:translate-y-0 transition-all"
                >
                  <CalendarDays className="h-4 w-4" />
                  Volver al planificador
                </button>

                <button
                  type="button"
                  data-testid="not-found-landing-link"
                  onClick={onGoToLanding}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-sand bg-softCream px-5 py-2.5 text-xs font-bold text-espresso hover:bg-peachTint transition-colors"
                >
                  <Home className="h-3.5 w-3.5 text-solar" />
                  Ir a la landing
                </button>
              </>
            ) : (
              <button
                type="button"
                data-testid="not-found-primary-cta"
                onClick={() => onNavigate('/')}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-solar px-5 py-3 text-sm font-bold text-white shadow-warmBtn hover:bg-solarDark hover:-translate-y-0.5 active:translate-y-0 transition-all"
              >
                <Home className="h-4 w-4" />
                Volver al inicio
              </button>
            )}

            <button
              type="button"
              data-testid="not-found-back-button"
              onClick={handleGoBack}
              className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-taupe hover:text-solar transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Regresar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
