import { FormEvent, useEffect, useState } from 'react';
import { CredentialResponse, GoogleLogin } from '@react-oauth/google';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import logoFull from '../../assets/logo-full.png';
import { LAST_EMAIL_STORAGE_KEY } from '../../api/httpClient';
import { useAuth } from '../../context/AuthContext';

type AuthMode = 'login' | 'register';

interface AuthScreenProps {
  initialMode?: AuthMode;
  onModeChange?: (mode: AuthMode) => void;
  onBackToLanding?: () => void;
  onForgotPassword?: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GOOGLE_CLIENT_ID = (
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || ''
).trim();

function getSavedEmail(): string {
  try {
    return window.localStorage.getItem(LAST_EMAIL_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function saveLastEmail(email: string | null): void {
  try {
    if (email) {
      window.localStorage.setItem(LAST_EMAIL_STORAGE_KEY, email);
    } else {
      window.localStorage.removeItem(LAST_EMAIL_STORAGE_KEY);
    }
  } catch {
    // Ignorar errores de almacenamiento restringido
  }
}

export function AuthScreen({
  initialMode = 'login',
  onModeChange,
  onBackToLanding,
  onForgotPassword,
}: AuthScreenProps) {
  const { login, register, loginWithGoogle, isAuthenticating } = useAuth();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState<string>(() =>
    initialMode === 'login' ? getSavedEmail() : ''
  );
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setShowPassword(false);
    setError(null);
  }, [initialMode]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setShowPassword(false);
    setError(null);
    onModeChange?.(nextMode);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (mode === 'register' && trimmedName.length < 2) {
      setError('Ingresa tu nombre completo (mínimo 2 caracteres).');
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    // Asegurar que la contraseña esté en modo oculto al enviar para que el gestor del navegador la reconozca
    setShowPassword(false);

    try {
      if (mode === 'login') {
        await login({ email: trimmedEmail, password, rememberMe });
      } else {
        await register({
          name: trimmedName,
          email: trimmedEmail,
          password,
          rememberMe,
        });
      }
      // Guardar únicamente el correo (nunca la contraseña) si el usuario eligió recordarlo
      if (rememberMe) {
        saveLastEmail(trimmedEmail);
      } else {
        saveLastEmail(null);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo completar la autenticación.'
      );
    }
  };

  const handleGoogleSuccess = async (response: CredentialResponse) => {
    setError(null);
    if (!response.credential) {
      setError('No se recibió el token de autenticación de Google.');
      return;
    }

    // Asegurar que la contraseña esté en modo oculto al enviar para que el gestor del navegador la reconozca
    setShowPassword(false);

    try {
      await loginWithGoogle(response.credential, rememberMe);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar sesión con Google.'
      );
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
      <svg
        aria-hidden="true"
        className="pointer-events-none hidden sm:block fixed bottom-24 left-14 w-9 h-9 text-solar/50 landing-animate-float"
        style={{ animationDelay: '-3s' }}
        viewBox="0 0 100 100"
        fill="currentColor"
      >
        <path d="M44 4h12v32l23-23 8 8-23 23h32v12H64l23 23-8 8-23-23v32H44V64L21 87l-8-8 23-23H4V44h32L13 21l8-8 23 23V4z" />
      </svg>

      <div className="relative z-10 w-full max-w-[440px] animate-view-enter">
        {onBackToLanding && (
          <div className="mb-5 flex justify-center sm:justify-start">
            <button
              type="button"
              onClick={onBackToLanding}
              className="group inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-sm font-semibold text-taupe hover:text-solar transition-colors"
            >
              <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
              Volver al inicio
            </button>
          </div>
        )}

        {/* Marca Planifica */}
        <div className="flex flex-col items-center text-center mb-6">
          <img
            src={logoFull}
            alt="Planifica — Organiza tu semana"
            className="h-14 sm:h-16 w-auto max-w-[260px] object-contain mb-2"
          />
          <p className="text-sm sm:text-[15px] font-medium text-taupe">
            Organiza tu semana con{' '}
            <span className="font-script text-2xl font-bold text-solar align-baseline">
              claridad y enfoque
            </span>
          </p>
        </div>

        {/* Tarjeta centrada */}
        <div className="rounded-3xl bg-white border border-sand p-6 sm:p-8 shadow-warmCard">
          {/* Pestañas Iniciar sesión / Crear cuenta */}
          <div
            className="grid grid-cols-2 gap-1 rounded-2xl bg-creamTrack border border-sandLight p-1.5 mb-6"
            role="tablist"
            aria-label="Opciones de acceso"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              data-testid="auth-tab-login"
              onClick={() => switchMode('login')}
              className={`rounded-xl py-2.5 text-sm transition-all ${
                mode === 'login'
                  ? 'bg-solar text-white font-bold shadow-sm'
                  : 'text-taupe font-semibold hover:text-espresso'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              data-testid="auth-tab-register"
              onClick={() => switchMode('register')}
              className={`rounded-xl py-2.5 text-sm transition-all ${
                mode === 'register'
                  ? 'bg-solar text-white font-bold shadow-sm'
                  : 'text-taupe font-semibold hover:text-espresso'
              }`}
            >
              Crear cuenta
            </button>
          </div>

          <form
            key={mode}
            id={mode === 'login' ? 'login-form' : 'register-form'}
            method="post"
            action={mode === 'login' ? '/login' : '/register'}
            onSubmit={handleSubmit}
            autoComplete="on"
            noValidate
            className="space-y-4"
          >
            {error && (
              <div
                role="alert"
                data-testid="auth-error"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                <AlertCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                <span className="leading-snug">{error}</span>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-bold text-espresso mb-1.5"
                >
                  Nombre completo
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Ana Torres"
                    className="w-full rounded-xl border border-sand bg-softCream pl-10 pr-4 py-3 text-sm text-espresso placeholder:text-muted focus:bg-white focus:border-solar focus:ring-4 focus:ring-solar/15 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-bold text-espresso mb-1.5"
              >
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tucorreo@ejemplo.com"
                  className="w-full rounded-xl border border-sand bg-softCream pl-10 pr-4 py-3 text-sm text-espresso placeholder:text-muted focus:bg-white focus:border-solar focus:ring-4 focus:ring-solar/15 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-xs font-bold text-espresso"
                >
                  Contraseña
                </label>
                {mode === 'login' && onForgotPassword && (
                  <button
                    type="button"
                    data-testid="forgot-password-link"
                    onClick={onForgotPassword}
                    className="text-xs font-bold text-solar hover:text-solarDark transition-colors"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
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

            <label className="flex items-center gap-2.5 cursor-pointer select-none pt-0.5">
              <input
                id="auth-remember-me"
                name="rememberMe"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                data-testid="auth-remember-me"
                className="h-4 w-4 rounded border-sand accent-solar cursor-pointer"
              />
              <span className="text-xs font-semibold text-taupe">
                Recordar mi correo / Mantener sesión iniciada
              </span>
            </label>

            <button
              type="submit"
              disabled={isAuthenticating}
              data-testid="auth-submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-solar px-4 py-3.5 text-sm font-bold text-white shadow-warmBtn hover:bg-solarDark hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 transition-all mt-2"
            >
              {isAuthenticating && <Loader2 className="h-4 w-4 animate-spin" />}
              {isAuthenticating
                ? mode === 'login'
                  ? 'Iniciando sesión...'
                  : 'Creando cuenta...'
                : mode === 'login'
                  ? 'Iniciar sesión'
                  : 'Crear cuenta'}
            </button>
          </form>

          {/* Separador y botón oficial de Google */}
          <div className="my-6 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-sandLight" />
            <span className="text-xs font-medium text-muted">
              o continúa con
            </span>
            <span className="h-px flex-1 bg-sandLight" />
          </div>

          <div
            data-testid="google-auth-container"
            className="flex flex-col items-center justify-center"
          >
            {GOOGLE_CLIENT_ID ? (
              <div className="w-full flex justify-center">
                <GoogleLogin
                  onSuccess={(res) => void handleGoogleSuccess(res)}
                  onError={() =>
                    setError(
                      'No se pudo completar el inicio de sesión con Google.'
                    )
                  }
                  text={mode === 'login' ? 'signin_with' : 'signup_with'}
                  shape="pill"
                  theme="outline"
                  size="large"
                  width="320"
                />
              </div>
            ) : (
              <div className="w-full space-y-2 text-center">
                <button
                  type="button"
                  disabled
                  title="Configura VITE_GOOGLE_CLIENT_ID en frontend/.env para habilitar Google"
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-full border border-sand bg-softCream px-4 py-3 text-sm font-bold text-taupe cursor-not-allowed"
                >
                  <svg
                    className="h-5 w-5 shrink-0"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  Continuar con Google
                </button>
                <p className="text-[11px] text-muted leading-relaxed">
                  Configura{' '}
                  <code className="font-mono bg-creamTrack text-taupe px-1.5 py-0.5 rounded">
                    VITE_GOOGLE_CLIENT_ID
                  </code>{' '}
                  en <code className="font-mono text-taupe">frontend/.env</code>{' '}
                  para activar.
                </p>
              </div>
            )}
          </div>

          <p className="mt-5 text-center text-xs font-medium text-taupe">
            {mode === 'login' ? (
              <>
                ¿No tienes cuenta?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-bold text-solar hover:text-solarDark"
                >
                  Regístrate
                </button>
              </>
            ) : (
              <>
                ¿Ya tienes una cuenta?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-bold text-solar hover:text-solarDark"
                >
                  Inicia sesión
                </button>
              </>
            )}
          </p>
        </div>

        <p className="mt-6 text-center text-xs font-medium text-muted">
          Tus tareas y horarios son privados y se sincronizan con tu cuenta.
        </p>
      </div>
    </div>
  );
}
