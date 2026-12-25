import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  Lock,
  Mail,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { usersApi } from '../../api/usersApi';
import { AuthUser } from '../../types/auth';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface SettingsViewProps {
  user: AuthUser;
  onUserUpdated: (user: AuthUser) => void;
  onStartTour: () => void;
  onAccountDeleted: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
}

export function SettingsView({
  user,
  onUserUpdated,
  onStartTour,
  onAccountDeleted,
  onNotify,
}: SettingsViewProps) {
  // Perfil
  const [name, setName] = useState(user.name);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Avatar
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);

  // Seguridad
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  // Zona de peligro
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  useEffect(() => {
    setName(user.name);
  }, [user.name]);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user.avatarUrl, avatarPreview]);

  const displayedAvatar = avatarPreview ?? user.avatarUrl;
  const trimmedName = name.trim();
  const isNameDirty = trimmedName !== user.name;
  const isGoogleAccount = user.authProvider === 'google';

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (trimmedName.length < 2) {
      onNotify('error', 'El nombre completo debe tener al menos 2 caracteres.');
      return;
    }

    setIsSavingProfile(true);
    try {
      const res = await usersApi.updateProfile({ name: trimmedName });
      onUserUpdated(res.user);
      onNotify('success', 'Perfil actualizado');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'No se pudo actualizar el perfil.'
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleAvatarFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Limpiar el input para permitir volver a elegir el mismo archivo si hace falta
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      onNotify('error', 'Formato no válido. Usa una imagen JPG, PNG o WebP.');
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      onNotify('error', 'La imagen supera los 2 MB');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      onNotify('error', 'No se pudo leer la imagen seleccionada.');
    };
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        onNotify('error', 'La imagen seleccionada está vacía.');
        return;
      }

      // Vista previa inmediata antes de completar la subida
      setAvatarPreview(dataUrl);
      setAvatarFailed(false);
      setIsUpdatingAvatar(true);

      try {
        const res = await usersApi.uploadAvatar(dataUrl);
        onUserUpdated(res.user);
        setAvatarPreview(null);
        onNotify('success', 'Foto de perfil actualizada');
      } catch (err) {
        setAvatarPreview(null);
        onNotify(
          'error',
          err instanceof Error
            ? err.message
            : 'No se pudo subir la foto de perfil.'
        );
      } finally {
        setIsUpdatingAvatar(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = async () => {
    setIsUpdatingAvatar(true);
    try {
      const res = await usersApi.removeAvatar();
      setAvatarPreview(null);
      setAvatarFailed(false);
      onUserUpdated(res.user);
      onNotify('success', 'Foto de perfil eliminada');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'No se pudo quitar la foto.'
      );
    } finally {
      setIsUpdatingAvatar(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (!currentPassword) {
      setPasswordError('Ingresa tu contraseña actual.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Las contraseñas nuevas no coinciden.');
      return;
    }

    setIsSavingPassword(true);
    try {
      const res = await usersApi.changePassword({
        currentPassword,
        newPassword,
      });
      onUserUpdated(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify('success', 'Contraseña actualizada correctamente');
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar la contraseña.';
      setPasswordError(message);
      onNotify('error', message);
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setIsDeletingAccount(true);
    try {
      await usersApi.deleteAccount();
      setIsDeleteModalOpen(false);
      onAccountDeleted();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'No se pudo eliminar la cuenta.'
      );
      setIsDeletingAccount(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-5 sm:py-7">
      <div className="mx-auto max-w-3xl space-y-5 animate-view-enter pb-10">
        {/* Sección 1: Perfil */}
        <section
          aria-labelledby="settings-profile-heading"
          className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-card"
        >
          <div className="flex items-start gap-3 mb-5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <User className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2
                id="settings-profile-heading"
                className="text-sm sm:text-base font-bold text-slate-900"
              >
                Perfil
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Actualiza tu foto y la información visible de tu cuenta.
              </p>
            </div>
          </div>

          {/* Foto de perfil */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 mb-5 border-b border-slate-100">
            <div className="relative shrink-0 self-start">
              {displayedAvatar && !avatarFailed ? (
                <img
                  src={displayedAvatar}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  data-testid="settings-avatar-preview"
                  className="h-20 w-20 rounded-full object-cover ring-4 ring-indigo-50 border border-slate-200"
                />
              ) : (
                <div
                  data-testid="settings-avatar-initials"
                  className="flex h-20 w-20 items-center justify-center rounded-full bg-indigo-600 text-2xl font-bold text-white ring-4 ring-indigo-50 uppercase select-none"
                >
                  {getUserInitials(user.name)}
                </div>
              )}

              {isUpdatingAvatar && (
                <div className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-900/45 text-white">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-2.5">
              <div>
                <p className="text-xs font-semibold text-slate-800">
                  Foto de perfil
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Formatos JPG, PNG o WebP. Tamaño máximo de 2 MB.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarFileChange}
                  className="hidden"
                  data-testid="settings-avatar-input"
                />
                <button
                  type="button"
                  disabled={isUpdatingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="settings-upload-avatar-btn"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:bg-indigo-700 disabled:opacity-60 transition-colors"
                >
                  <Camera className="h-3.5 w-3.5" />
                  {displayedAvatar ? 'Cambiar foto' : 'Subir foto'}
                </button>

                {user.avatarUrl && (
                  <button
                    type="button"
                    disabled={isUpdatingAvatar}
                    onClick={() => void handleRemoveAvatar()}
                    data-testid="settings-remove-avatar-btn"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 disabled:opacity-60 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Quitar foto
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Nombre y Correo */}
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label
                htmlFor="settings-name"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Nombre completo
              </label>
              <input
                id="settings-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                placeholder="Tu nombre completo"
                data-testid="settings-name-input"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="settings-email"
                  className="text-xs font-semibold text-slate-700"
                >
                  Correo electrónico
                </label>
                <span
                  data-testid="settings-auth-provider-badge"
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold border ${
                    isGoogleAccount
                      ? 'border-sky-200 bg-sky-50 text-sky-700'
                      : 'border-indigo-200 bg-indigo-50 text-indigo-700'
                  }`}
                >
                  <Mail className="h-3 w-3" />
                  {isGoogleAccount ? 'Google' : 'Correo y contraseña'}
                </span>
              </div>
              <input
                id="settings-email"
                type="email"
                value={user.email}
                readOnly
                disabled
                data-testid="settings-email-readonly"
                className="w-full rounded-xl border border-slate-200 bg-slate-100/80 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={isSavingProfile || !isNameDirty || trimmedName.length < 2}
                data-testid="settings-save-profile-btn"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isSavingProfile ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Guardar cambios
              </button>
            </div>
          </form>
        </section>

        {/* Sección 2: Seguridad */}
        <section
          aria-labelledby="settings-security-heading"
          className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-card"
        >
          <div className="flex items-start gap-3 mb-5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <ShieldCheck className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2
                id="settings-security-heading"
                className="text-sm sm:text-base font-bold text-slate-900"
              >
                Seguridad
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Mantén protegida tu cuenta de Planifica.
              </p>
            </div>
          </div>

          {isGoogleAccount ? (
            <div
              data-testid="settings-google-security-note"
              className="flex items-start gap-3 rounded-xl border border-sky-200/80 bg-sky-50/70 p-4 text-xs text-sky-900"
            >
              <Lock className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5 leading-relaxed">
                <p className="font-semibold">Acceso gestionado por Google</p>
                <p className="text-sky-800/90">
                  Iniciaste sesión con tu cuenta de Google, por lo que no necesitas
                  una contraseña en Planifica. Puedes administrar tu seguridad
                  directamente desde tu cuenta de Google.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-4">
              {passwordError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  {passwordError}
                </div>
              )}

              <div>
                <label
                  htmlFor="settings-current-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Contraseña actual
                </label>
                <div className="relative">
                  <input
                    id="settings-current-password"
                    type={showCurrentPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Ingresa tu contraseña actual"
                    data-testid="settings-current-password-input"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label={
                      showCurrentPassword
                        ? 'Ocultar contraseña actual'
                        : 'Mostrar contraseña actual'
                    }
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="settings-new-password"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Nueva contraseña
                  </label>
                  <div className="relative">
                    <input
                      id="settings-new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      data-testid="settings-new-password-input"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                      aria-label={
                        showNewPassword
                          ? 'Ocultar nueva contraseña'
                          : 'Mostrar nueva contraseña'
                      }
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="settings-confirm-password"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Confirmar nueva contraseña
                  </label>
                  <div className="relative">
                    <input
                      id="settings-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repite la nueva contraseña"
                      data-testid="settings-confirm-password-input"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                      aria-label={
                        showConfirmPassword
                          ? 'Ocultar confirmación'
                          : 'Mostrar confirmación'
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={isSavingPassword}
                  data-testid="settings-save-password-btn"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  {isSavingPassword ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                  Actualizar contraseña
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Sección 3: Preferencias de Planifica */}
        <section
          aria-labelledby="settings-preferences-heading"
          className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-card"
        >
          <div className="flex items-start gap-3 mb-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <Sparkles className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2
                id="settings-preferences-heading"
                className="text-sm sm:text-base font-bold text-slate-900"
              >
                Preferencias de Planifica
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Repasa el recorrido guiado cuando necesites recordar cómo organizar
                tu semana.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div>
              <p className="text-xs font-semibold text-slate-800">
                Tutorial interactivo
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Vuelve a mostrar la guía paso a paso dentro del planificador semanal.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartTour}
              data-testid="settings-replay-tour-btn"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Volver a ver el tutorial interactivo
            </button>
          </div>
        </section>

        {/* Sección 4: Zona de peligro */}
        <section
          aria-labelledby="settings-danger-heading"
          className="rounded-2xl border border-rose-200/90 bg-rose-50/60 p-5 sm:p-6"
        >
          <div className="flex items-start gap-3 mb-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 border border-rose-200">
              <AlertTriangle className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2
                id="settings-danger-heading"
                className="text-sm sm:text-base font-bold text-rose-900"
              >
                Zona de peligro
              </h2>
              <p className="text-xs text-rose-800/80 mt-0.5 leading-relaxed">
                Eliminar tu cuenta borrará de forma permanente tu perfil, tus tareas
                y todas tus programaciones semanales. Esta acción no se puede
                deshacer.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDeleteModalOpen(true)}
            data-testid="settings-delete-account-btn"
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Eliminar cuenta
          </button>
        </section>
      </div>

      {/* Modal de confirmación para eliminar cuenta */}
      {isDeleteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-modal-title"
        >
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px]"
            onClick={() => !isDeletingAccount && setIsDeleteModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div>
                  <h3
                    id="delete-account-modal-title"
                    className="text-base font-bold text-slate-900"
                  >
                    ¿Eliminar tu cuenta?
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Se eliminará tu usuario (<strong>{user.email}</strong>) junto con
                    todas tus tareas y horarios programados en cascada. Esta acción
                    es permanente.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setIsDeleteModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Cerrar confirmación"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setIsDeleteModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => void handleConfirmDeleteAccount()}
                data-testid="confirm-delete-account-btn"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {isDeletingAccount && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                Sí, eliminar cuenta
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
