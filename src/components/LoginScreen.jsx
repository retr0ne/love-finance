import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  KeyRound,
  Loader2,
  Moon,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const USERS = [
  {
    id: 'dylan',
    name: 'Dylan',
    email: 'dylan@hogar.local',
    emoji: '🧑🏻',
    previewClass: 'login-preview-dylan',
  },
  {
    id: 'anny',
    name: 'Anny',
    email: 'anny@hogar.local',
    emoji: '👩🏻',
    previewClass: 'login-preview-anny',
  },
];

function getReadableErrorMessage(error) {
  if (!error) return '';
  const message = error.message?.toLowerCase() || '';

  if (
    message.includes('invalid login credentials') ||
    message.includes('invalid_credentials')
  ) {
    return 'La clave ingresada es incorrecta. Verifica e inténtalo de nuevo.';
  }

  if (message.includes('email not confirmed')) {
    return 'La cuenta aún requiere confirmación de correo en Supabase.';
  }

  if (message.includes('too many requests')) {
    return 'Demasiados intentos seguidos. Espera unos segundos antes de reintentar.';
  }

  if (message.includes('fetch') || message.includes('network')) {
    return 'No fue posible conectar con el servidor. Revisa tu conexión a internet.';
  }

  return error.message || 'No se pudo iniciar sesión. Inténtalo nuevamente.';
}

export default function LoginScreen() {
  const { signIn } = useAuth();
  const { mode, toggleMode } = useTheme();
  const [selectedUser, setSelectedUser] = useState(null);
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleSelectUser(userOption) {
    setSelectedUser(userOption);
    setPassword('');
    setErrorMessage('');
  }

  function handleChangeUser() {
    setSelectedUser(null);
    setPassword('');
    setErrorMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!selectedUser) return;

    if (!password.trim()) {
      setErrorMessage('Por favor ingresa tu clave para entrar.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    const { error } = await signIn(selectedUser.email, password);

    if (error) {
      setErrorMessage(getReadableErrorMessage(error));
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))] text-[var(--text-primary)]">
      {/* Interruptor flotante Liquid Glass en esquina superior derecha */}
      <button
        type="button"
        onClick={toggleMode}
        title={
          mode === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
        }
        aria-label={
          mode === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
        }
        className="liquid-glass-pill absolute right-4 top-[max(1rem,env(safe-area-inset-top))] inline-flex h-10 w-10 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        {mode === 'dark' ? (
          <Sun className="h-4 w-4" strokeWidth={1.8} />
        ) : (
          <Moon className="h-4 w-4" strokeWidth={1.8} />
        )}
      </button>

      <div className="w-full max-w-sm space-y-6">
        {/* Encabezado */}
        <div className="flex flex-col items-center text-center">
          <div className="liquid-glass-floating mb-3.5 rounded-3xl p-1.5">
            <img
              src="/favicon_finenpareja.png"
              alt="Logo Lista del Hogar"
              className="h-12 w-12 rounded-2xl object-cover"
            />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Lista del Hogar
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {selectedUser
              ? `Ingresa la clave de ${selectedUser.name}`
              : 'Selecciona tu perfil para continuar'}
          </p>
        </div>

        {!selectedUser ? (
          /* Paso 1: Tarjetas Liquid Glass Flotantes para Dylan y Anny */
          <div className="grid grid-cols-2 gap-3.5">
            {USERS.map((person) => (
              <button
                key={person.id}
                type="button"
                onClick={() => handleSelectUser(person)}
                style={{
                  boxShadow:
                    'inset 0 1px 0 0 var(--glass-highlight), var(--glass-shadow-floating)',
                }}
                className={`${person.previewClass} liquid-glass-floating group relative flex flex-col items-center justify-center overflow-hidden rounded-[28px] px-4 py-7 text-center transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent-primary)] active:scale-[0.97]`}
              >
                {/* Destello ambiental suave superior */}
                <span
                  aria-hidden="true"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--accent-primary) 26%, transparent), transparent 72%)',
                  }}
                  className="pointer-events-none absolute inset-x-0 top-0 h-20 opacity-80 transition-opacity duration-300 group-hover:opacity-100"
                />

                <span
                  className="relative mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--glass-border)] bg-[var(--accent-soft)] text-3xl shadow-[inset_0_1px_0_var(--glass-highlight)] transition-transform duration-300 group-hover:scale-105"
                  aria-hidden="true"
                >
                  {person.emoji}
                </span>

                <span className="relative text-base font-semibold text-[var(--text-primary)]">
                  {person.name}
                </span>

                <span className="relative mt-1.5 inline-flex items-center gap-1 rounded-full border border-[var(--accent-primary)]/25 bg-[var(--accent-soft)] px-3 py-0.5 text-[11px] font-medium text-[var(--accent-text)]">
                  Entrar
                </span>
              </button>
            ))}
          </div>
        ) : (
          /* Paso 2: Panel Liquid Glass iluminado con el borde especular del usuario elegido */
          <div
            style={{
              borderColor:
                'color-mix(in srgb, var(--accent-primary) 48%, var(--glass-border))',
              boxShadow:
                'inset 0 1px 0 0 var(--glass-highlight), 0 0 0 1px color-mix(in srgb, var(--accent-primary) 18%, transparent), var(--glass-shadow-floating)',
            }}
            className={`${selectedUser.previewClass} modal-panel-glass space-y-4 p-5`}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--glass-border)] bg-[var(--accent-soft)] text-xl shadow-[inset_0_1px_0_var(--glass-highlight)]"
                  aria-hidden="true"
                >
                  {selectedUser.emoji}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {selectedUser.name}
                  </p>
                  <p className="text-xs font-medium text-[var(--accent-text)]">
                    Perfil seleccionado
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleChangeUser}
                disabled={submitting}
                className="liquid-glass-pill inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
                Cambiar
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="user-password"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Clave de acceso
                </label>
                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                    strokeWidth={1.8}
                  />
                  <input
                    id="user-password"
                    type="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMessage) setErrorMessage('');
                    }}
                    placeholder="••••••••"
                    autoFocus
                    autoComplete="current-password"
                    disabled={submitting}
                    className="input-base pl-10"
                  />
                </div>
              </div>

              {errorMessage && (
                <div role="alert" className="alert-error">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    strokeWidth={1.8}
                  />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-2.5"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
                    Entrando...
                  </>
                ) : (
                  'Entrar'
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
