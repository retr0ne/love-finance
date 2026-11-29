import { CheckCircle2, Info, X } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const isInfo = toast.variant === 'info';

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 md:bottom-6"
    >
      <div className="liquid-glass-floating pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-full px-4 py-2.5 text-xs font-medium text-[var(--text-primary)]">
        {isInfo ? (
          <Info className="h-4 w-4 shrink-0 text-sky-500" strokeWidth={2} />
        ) : (
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-[var(--income-text)]"
            strokeWidth={2}
          />
        )}
        <span className="leading-snug">{toast.message}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar notificación"
          className="ml-0.5 rounded-full p-1 text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
        >
          <X className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
