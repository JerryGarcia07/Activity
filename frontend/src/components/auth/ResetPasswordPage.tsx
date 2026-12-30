import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
} from 'lucide-react';
import logoFull from '../../assets/logo-full.png';
import { authApi } from '../../api/authApi';

interface ResetPasswordPageProps {
  onGoToLogin: () => void;
  onRequestNewLink: () => void;
}

export function ResetPasswordPage({
  onGoToLogin,
  onRequestNewLink,
}: ResetPasswordPageProps) {
  const token = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('token') || '').trim();
  }, []);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setShowPassword(false);
    setShowConfirm(false);
    setIsSubmitting(true);
    try {
      const res = await authApi.resetPassword({ token, password });
      setSuccessMessage(res.message);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo restablecer la contraseña. Solicita un nuevo enlace.'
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

      <div className="relative z-10 w-full max-w-[440px] animate-view-enter">
        <div className="mb-5 flex justify-center sm:justify-start">
          <button
            type="button"
            onClick={onGoToLogin}
            className="group inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-sm font-semibold text-taupe hover:text-solar transition-colors"
          >
            <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
            Ir a iniciar sesión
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
          {!token ? (
            <div className="text-center space-y-4" data-testid="reset-missing-token">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-200">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <h1 className="font-display text-xl text-espresso tracking-tight">
                  Enlace incompleto
                </h1>
                <p className="text-sm text-cocoa leading-relaxed">
                  No encontramos un token de recuperación válido en esta
                  dirección. Solicita un nuevo enlace para cambiar tu contraseña.
                </p>
              </div>
              <button
                type="button"
                onClick={onRequestNewLink}
                className="w-full inline-flex items-center justify-center rounded-full bg-solar px-4 py-3 text-sm font-bold text-white shadow-warmBtn hover:bg-solarDark transition-all"
              >
                Solicitar nuevo enlace
              </button>
            </div>
          ) : successMessage ? (
            <div className="text-center space-y-4" data-testid="reset-success">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emeraldDone border border-emerald-200">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <h1 className="font-display text-xl text-espresso tracking-tight">
                  ¡Contraseña actualizada!
                </h1>
                <p className="text-sm text-cocoa leading-relaxed">
                  {successMessage}
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToLogin}
                className="w-full inline-flex items-center justify-center rounded-full bg-solar px-4 py-3 text-sm font-bold text-white shadow-warmBtn hover:bg-solarDark transition-all"
              >
                Iniciar sesión
              </button>
            </div>
          ) : (
            <>
              <div className="mb-5">
                <h1 className="font-display text-2xl text-espresso tracking-tight">
                  Nueva contraseña
                </h1>
                <p className="mt-1.5 text-sm text-cocoa leading-relaxed">
                  Elige una nueva contraseña segura (mínimo 6 caracteres) para tu
                  cuenta.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    data-testid="reset-error"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                  >
                    <AlertCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                    <span className="leading-snug">{error}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="reset-password"
                    className="block text-xs font-bold text-espresso mb-1.5"
                  >
                    Nueva contraseña
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                    <input
                      id="reset-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      data-testid="reset-password-input"
                      className="w-full rounded-xl border border-sand bg-softCream pl-10 pr-11 py-3 text-sm text-espresso placeholder:text-muted focus:bg-white focus:border-solar focus:ring-4 focus:ring-solar/15 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted hover:bg-peachTint/60 hover:text-solar"
                      aria-label={
                        showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-xs font-bold text-espresso mb-1.5"
                  >
                    Confirmar nueva contraseña
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                    <input
                      id="reset-confirm-password"
                      name="confirmPassword"
                      type={showConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repite la nueva contraseña"
                      data-testid="reset-confirm-input"
                      className="w-full rounded-xl border border-sand bg-softCream pl-10 pr-11 py-3 text-sm text-espresso placeholder:text-muted focus:bg-white focus:border-solar focus:ring-4 focus:ring-solar/15 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted hover:bg-peachTint/60 hover:text-solar"
                      aria-label={
                        showConfirm ? 'Ocultar confirmación' : 'Mostrar confirmación'
                      }
                    >
                      {showConfirm ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  data-testid="reset-submit-btn"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-solar px-4 py-3.5 text-sm font-bold text-white shadow-warmBtn hover:bg-solarDark hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 transition-all"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting ? 'Actualizando...' : 'Guardar nueva contraseña'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
