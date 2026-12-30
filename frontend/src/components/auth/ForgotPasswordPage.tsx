import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
} from 'lucide-react';
import logoFull from '../../assets/logo-full.png';
import { authApi } from '../../api/authApi';

interface ForgotPasswordPageProps {
  onBackToLogin: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordPage({ onBackToLogin }: ForgotPasswordPageProps) {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await authApi.forgotPassword({ email: trimmedEmail });
      setSuccessMessage(res.message);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo procesar tu solicitud. Inténtalo nuevamente.'
      );
    } finally {
      setIsSubmitting(false);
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
        className="pointer-events-none hidden sm:block fixed top-16 right-16 w-12 h-12 text-pinkPop/65 landing-animate-float"
        viewBox="0 0 100 100"
        fill="currentColor"
      >
        <path d="M44 4h12v32l23-23 8 8-23 23h32v12H64l23 23-8 8-23-23v32H44V64L21 87l-8-8 23-23H4V44h32L13 21l8-8 23 23V4z" />
      </svg>

      <div className="relative z-10 w-full max-w-[440px] animate-view-enter">
        <div className="mb-5 flex justify-center sm:justify-start">
          <button
            type="button"
            onClick={onBackToLogin}
            className="group inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-sm font-semibold text-taupe hover:text-solar transition-colors"
          >
            <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
            Volver a iniciar sesión
          </button>
        </div>

        <div className="flex flex-col items-center text-center mb-6">
          <img
            src={logoFull}
            alt="Planifica — Organiza tu semana"
            className="h-14 sm:h-16 w-auto max-w-[260px] object-contain mb-2"
          />
        </div>

        <div className="rounded-3xl bg-white border border-sand p-6 sm:p-8 shadow-warmCard">
          {successMessage ? (
            <div className="text-center space-y-4" data-testid="forgot-success">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emeraldDone border border-emerald-200">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <h1 className="font-display text-xl text-espresso tracking-tight">
                  Revisa tu correo
                </h1>
                <p className="text-sm text-cocoa leading-relaxed">
                  {successMessage}
                </p>
                <p className="text-xs text-muted leading-relaxed pt-1">
                  El enlace expirará en <strong>30 minutos</strong> y solo se
                  puede usar una vez. Si no lo ves, revisa tu carpeta de spam.
                </p>
              </div>
              <button
                type="button"
                onClick={onBackToLogin}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-solar px-4 py-3 text-sm font-bold text-white shadow-warmBtn hover:bg-solarDark transition-all"
              >
                Volver a iniciar sesión
              </button>
            </div>
          ) : (
            <>
              <div className="mb-5">
                <h1 className="font-display text-2xl text-espresso tracking-tight">
                  Recuperar contraseña
                </h1>
                <p className="mt-1.5 text-sm text-cocoa leading-relaxed">
                  Ingresa el correo asociado a tu cuenta y te enviaremos un
                  enlace para crear una nueva contraseña.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    data-testid="forgot-error"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                  >
                    <AlertCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                    <span className="leading-snug">{error}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="forgot-email"
                    className="block text-xs font-bold text-espresso mb-1.5"
                  >
                    Correo electrónico
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                    <input
                      id="forgot-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tucorreo@ejemplo.com"
                      data-testid="forgot-email-input"
                      className="w-full rounded-xl border border-sand bg-softCream pl-10 pr-4 py-3 text-sm text-espresso placeholder:text-muted focus:bg-white focus:border-solar focus:ring-4 focus:ring-solar/15 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  data-testid="forgot-submit-btn"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-solar px-4 py-3.5 text-sm font-bold text-white shadow-warmBtn hover:bg-solarDark hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 transition-all"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting ? 'Enviando enlace...' : 'Enviar enlace'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
