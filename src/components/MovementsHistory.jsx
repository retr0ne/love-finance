import { ArrowDownLeft, ArrowUpRight, ReceiptText } from 'lucide-react';
import { formatCurrency, formatShortDate } from '../utils/formatters';

export default function MovementsHistory({ movements = [], loading = false }) {
  if (loading) {
    return (
      <section className="liquid-glass space-y-3 p-4">
        <div className="h-4 w-32 animate-pulse rounded-full bg-[var(--bg-subtle)]" />
        <div className="space-y-2">
          <div className="h-12 animate-pulse rounded-2xl bg-[var(--bg-subtle)]" />
          <div className="h-12 animate-pulse rounded-2xl bg-[var(--bg-subtle)]" />
        </div>
      </section>
    );
  }

  return (
    <section className="liquid-glass space-y-3 p-4">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Últimos movimientos
        </h2>
        <span className="text-xs text-[var(--text-secondary)]">
          {movements.length} {movements.length === 1 ? 'registro' : 'registros'}
        </span>
      </div>

      {movements.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <ReceiptText className="h-4 w-4" strokeWidth={1.8} />
          </div>
          <p className="text-xs font-medium text-[var(--text-primary)]">
            Aún no hay movimientos registrados
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
            Los aportes y compras aparecerán aquí.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)]">
          {movements.slice(0, 20).map((movement) => {
            const isIncome = movement.type === 'ingreso';
            const authorName = movement.profiles?.name || 'Hogar';
            const authorEmoji = movement.profiles?.avatar_emoji || '';
            const defaultLabel = isIncome
              ? 'Aporte al presupuesto'
              : movement.items?.name
                ? `Compra: ${movement.items.name}`
                : 'Compra registrada';
            const description = movement.note || defaultLabel;

            return (
              <li
                key={movement.id}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      isIncome
                        ? 'bg-[var(--income-bg)] text-[var(--income-text)]'
                        : 'bg-[var(--expense-bg)] text-[var(--expense-text)]'
                    }`}
                  >
                    {isIncome ? (
                      <ArrowDownLeft className="h-4 w-4" strokeWidth={2} />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                      {description}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                      <span className="font-medium text-[var(--text-primary)] opacity-80">
                        {authorEmoji ? `${authorEmoji} ` : ''}
                        {authorName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatShortDate(movement.created_at)}</span>
                    </p>
                  </div>
                </div>

                <span
                  className={`shrink-0 text-xs font-semibold tabular-nums ${
                    isIncome
                      ? 'text-[var(--income-text)]'
                      : 'text-[var(--expense-text)]'
                  }`}
                >
                  {isIncome ? '+' : '-'}
                  {formatCurrency(Math.abs(Number(movement.amount) || 0))}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
