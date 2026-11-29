import { useEffect, useState } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';

const DISMISS_STORAGE_KEY = 'hogar_pwa_install_dismissed';

function isRunningStandalone() {
  if (typeof window === 'undefined') return true;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator?.standalone === true
  );
}

function isIosSafariBrowser() {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' &&
      window.navigator.maxTouchPoints > 1);
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  return isIOS && isSafari;
}

export default function InstallPwaBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === 'undefined') return true;
    try {
      return window.localStorage.getItem(DISMISS_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (isRunningStandalone()) return;

    if (isIosSafariBrowser()) {
      setShowIosGuide(true);
    }

    function handleBeforeInstallPrompt(event) {
      event.preventDefault();
      setDeferredPrompt(event);
    }

    function handleAppInstalled() {
      setDeferredPrompt(null);
      setShowIosGuide(false);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  function handleDismiss() {
    setDismissed(true);
    setDeferredPrompt(null);
    setShowIosGuide(false);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignora almacenamiento restringido
    }
  }

  async function handleInstallClick() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice?.outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  }

  if (dismissed || isRunningStandalone()) {
    return null;
  }

  if (!deferredPrompt && !showIosGuide) {
    return null;
  }

  return (
    <aside
      aria-label="Instalar aplicación"
      className="liquid-glass-floating flex items-center justify-between gap-3 rounded-3xl px-3.5 py-2.5"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <img
          src="/pwa-192x192.png"
          alt=""
          aria-hidden="true"
          className="h-9 w-9 shrink-0 rounded-2xl border border-[var(--glass-border)] object-cover"
        />

        {deferredPrompt ? (
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
              Instala Hogar en tu inicio
            </p>
            <p className="truncate text-[11px] text-[var(--text-secondary)]">
              Acceso rápido a pantalla completa
            </p>
          </div>
        ) : (
          <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
            <strong className="font-semibold text-[var(--text-primary)]">
              Instalar en iPhone:
            </strong>{' '}
            toca{' '}
            <span className="inline-flex items-center gap-0.5 font-medium text-[var(--text-primary)]">
              Compartir <Share className="inline h-3 w-3" strokeWidth={2} />
            </span>{' '}
            y luego{' '}
            <span className="inline-flex items-center gap-0.5 font-medium text-[var(--text-primary)]">
              Agregar a inicio{' '}
              <PlusSquare className="inline h-3 w-3" strokeWidth={2} />
            </span>
            .
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstallClick}
            className="btn-primary px-3 py-1.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={2} />
            Instalar
          </button>
        )}

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Cerrar aviso de instalación"
          className="liquid-glass-pill inline-flex h-7 w-7 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <X className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
      </div>
    </aside>
  );
}
