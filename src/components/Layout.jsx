import { useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  LogOut,
  Moon,
  ShoppingBag,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const NAV_ITEMS = [
  { id: 'list', label: 'Compras', icon: ShoppingBag },
  { id: 'payments', label: 'Pagos', icon: CalendarDays },
  { id: 'stats', label: 'Estadísticas', icon: BarChart3 },
];

export default function Layout({
  children,
  activeView = 'list',
  onNavigate,
  pendingPaymentsCount = 0,
  isRealtimeLive = false,
  onOpenSplitSettings,
}) {
  const { profile, user, signOut } = useAuth();
  const { mode, toggleMode } = useTheme();
  const [signingOut, setSigningOut] = useState(false);

  const displayName =
    profile?.name || user?.email?.split('@')[0] || 'Usuario';
  const avatarEmoji = profile?.avatar_emoji || '🏠';

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
  }

  return (
    <div className="min-h-dvh text-[var(--text-primary)] transition-colors duration-300">
      {/* Capa de Navegación Superior Flotante respetando Safe Area (Notch / Dynamic Island) */}
      <div className="sticky top-[max(0.75rem,env(safe-area-inset-top))] z-40 px-3 pt-[env(safe-area-inset-top)] sm:px-5">
        <header className="liquid-glass-floating mx-auto flex w-full max-w-4xl items-center justify-between gap-2 rounded-full px-3 py-2 sm:px-4 sm:py-2.5">
          {/* Marca / Logo */}
          <div className="flex min-w-0 items-center gap-2.5 pl-0.5">
            <img
              src="/favicon_finenpareja.png"
              alt="Logo Hogar"
              className="h-8 w-8 shrink-0 rounded-full border border-[var(--glass-border)] object-cover shadow-subtle"
            />
            <span className="truncate text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Lista del Hogar
            </span>
          </div>

          {/* Segmented Control en cápsula para escritorio (md:flex) */}
          {onNavigate && (
            <nav
              aria-label="Navegación principal"
              className="hidden items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1 md:flex"
            >
              {NAV_ITEMS.map((nav) => {
                const Icon = nav.icon;
                const isActive = activeView === nav.id;
                const showBadge =
                  nav.id === 'payments' && pendingPaymentsCount > 0;

                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => onNavigate(nav.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 active:scale-[0.97] ${
                      isActive
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
                    <span>{nav.label}</span>
                    {showBadge && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                          isActive
                            ? 'bg-black/20 text-[var(--accent-on-primary)]'
                            : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        }`}
                      >
                        {pendingPaymentsCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Controles de usuario, regla de reparto y modo */}
          <div className="flex shrink-0 items-center gap-1">
            <div
              title={
                isRealtimeLive
                  ? 'Sincronización en tiempo real activa'
                  : 'Conectado'
              }
              className="flex max-w-[96px] items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--accent-soft)] px-2 py-1 text-xs font-medium text-[var(--accent-text)] sm:max-w-[160px] sm:gap-1.5 sm:px-2.5"
            >
              <span aria-hidden="true" className="shrink-0">
                {avatarEmoji}
              </span>
              <span className="truncate">{displayName}</span>
              {isRealtimeLive && (
                <span
                  aria-label="En vivo"
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--income-text)]"
                />
              )}
            </div>

            {onOpenSplitSettings && (
              <button
                type="button"
                onClick={onOpenSplitSettings}
                title="Regla de reparto en conjunto"
                aria-label="Regla de reparto en conjunto"
                className="liquid-glass-pill inline-flex h-8 w-8 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.9} />
              </button>
            )}

            <button
              type="button"
              onClick={toggleMode}
              title={
                mode === 'dark'
                  ? 'Cambiar a modo claro'
                  : 'Cambiar a modo oscuro'
              }
              aria-label={
                mode === 'dark'
                  ? 'Cambiar a modo claro'
                  : 'Cambiar a modo oscuro'
              }
              className="liquid-glass-pill inline-flex h-8 w-8 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {mode === 'dark' ? (
                <Sun className="h-4 w-4" strokeWidth={1.8} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.8} />
              )}
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="liquid-glass-pill inline-flex h-8 w-8 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>
        </header>
      </div>

      {/* Capa de Contenido Principal con Safe Area inferior */}
      <main className="mx-auto w-full max-w-md px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-5 sm:max-w-lg sm:px-6 md:pb-10">
        {children}
      </main>

      {/* Bottom Navigation Bar Flotante en Cápsula respetando Safe Area en iPhone */}
      {onNavigate && (
        <nav
          aria-label="Navegación móvil"
          className="liquid-glass-floating fixed bottom-[max(1rem,calc(env(safe-area-inset-bottom)+0.35rem))] left-4 right-4 z-40 mx-auto max-w-sm rounded-full px-2 py-1.5 md:hidden"
        >
          <div className="grid grid-cols-3 gap-1">
            {NAV_ITEMS.map((nav) => {
              const Icon = nav.icon;
              const isActive = activeView === nav.id;
              const showBadge =
                nav.id === 'payments' && pendingPaymentsCount > 0;

              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => onNavigate(nav.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 transition-all duration-200 active:scale-[0.96] ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-[inset_0_1px_0_var(--glass-highlight)] ring-1 ring-[var(--accent-primary)]/25'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <div className="relative flex items-center justify-center">
                    <Icon
                      className={`h-4 w-4 ${
                        isActive ? 'text-[var(--accent-primary)]' : ''
                      }`}
                      strokeWidth={isActive ? 2.1 : 1.8}
                    />
                    {showBadge && (
                      <span className="absolute -right-2.5 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 text-[9px] font-bold text-[var(--accent-on-primary)] shadow-sm">
                        {pendingPaymentsCount}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-semibold tracking-tight">
                    {nav.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
