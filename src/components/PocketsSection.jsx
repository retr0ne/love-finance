import { ArrowDownToLine, ArrowUpFromLine, Pencil, PiggyBank, Plus } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function PocketsSection({
  pockets = [],
  totalInPockets = 0,
  freeBalance = 0,
  loading = false,
  onCreatePocket,
  onEditPocket,
  onRequestDeposit,
  onRequestWithdraw,
}) {
  if (loading) {
    return (
      <section className="liquid-glass space-y-3 p-4">
        <div className="h-4 w-36 animate-pulse rounded-full bg-[var(--bg-subtle)]" />
        <div className="h-24 animate-pulse rounded-2xl bg-[var(--bg-subtle)]" />
      </section>
    );
  }

  return (
    <section className="liquid-glass space-y-3.5 p-4">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <PiggyBank
              className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
              strokeWidth={1.9}
            />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Bolsillos de ahorro
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Protegido:{' '}
            <strong className="font-semibold tabular-nums text-[var(--text-primary)]">
              {formatCurrency(totalInPockets)}
            </strong>
          </p>
        </div>

        <button
          type="button"
          onClick={onCreatePocket}
          className="btn-primary shrink-0 px-3 py-1.5 text-xs"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
          Nuevo bolsillo
        </button>
      </div>

      {pockets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-6 text-center">
          <span className="mb-1.5 text-2xl" aria-hidden="true">
            🏦
          </span>
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            Aún no tienen bolsillos creados
          </p>
          <p className="mt-0.5 max-w-xs text-[11px] text-[var(--text-secondary)]">
            Separa dinero para emergencias, viajes o mantenimiento sin sacarlo
            del presupuesto general.
          </p>
        </div>
      ) : (
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0">
          {pockets.map((pocket) => {
            const current = Number(pocket.current_amount) || 0;
            const target =
              pocket.target_amount !== null && pocket.target_amount !== undefined
                ? Number(pocket.target_amount)
                : null;
            const hasTarget = target !== null && target > 0;
            const pct = hasTarget
              ? Math.min(100, Math.round((current / target) * 100))
              : 0;

            return (
              <article
                key={pocket.id}
                className="liquid-glass-dense flex min-w-[238px] shrink-0 flex-col justify-between space-y-3 rounded-2xl p-3.5 sm:min-w-0"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-[var(--accent-soft)] text-base"
                      >
                        {pocket.emoji || '🏦'}
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {pocket.name}
                        </h3>
                        <p className="truncate text-sm font-bold tabular-nums text-[var(--text-primary)]">
                          {formatCurrency(current)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onEditPocket(pocket)}
                      aria-label={`Editar bolsillo ${pocket.name}`}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} />
                    </button>
                  </div>

                  {hasTarget && (
                    <div className="space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--accent-soft)]">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                        />
                      </div>
                      <p className="flex items-center justify-between text-[10px] tabular-nums text-[var(--text-secondary)]">
                        <span>{pct}% completado</span>
                        <span>Meta: {formatCurrency(target)}</span>
                      </p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  <button
                    type="button"
                    disabled={freeBalance <= 0}
                    onClick={() => onRequestDeposit(pocket)}
                    className="inline-flex items-center justify-center gap-1 rounded-full border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent-text)] transition hover:bg-[var(--accent-primary)] hover:text-[var(--accent-on-primary)] active:scale-[0.97] disabled:opacity-45"
                  >
                    <ArrowDownToLine className="h-3 w-3" strokeWidth={2} />
                    + Reservar
                  </button>

                  <button
                    type="button"
                    disabled={current <= 0}
                    onClick={() => onRequestWithdraw(pocket)}
                    className="liquid-glass-pill inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-45"
                  >
                    <ArrowUpFromLine className="h-3 w-3" strokeWidth={2} />
                    - Liberar
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
