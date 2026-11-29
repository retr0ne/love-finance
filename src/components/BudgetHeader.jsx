import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  HandCoins,
  History,
  Plus,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function BudgetHeader({
  availableBalance = 0,
  pendingSharedPayments = 0,
  totalInPockets = 0,
  freeBalance = 0,
  pendingTotal = 0,
  settlementSummary = null,
  loading = false,
  showHistory = false,
  showPockets = false,
  pocketsCount = 0,
  movementsCount = 0,
  onAddFunds,
  onTogglePockets,
  onToggleHistory,
  onOpenSettlements,
}) {
  const isNegativeFree = freeBalance < 0;

  return (
    <section className="liquid-glass space-y-3.5 p-4 sm:p-5">
      {/* Fila superior: Saldo Libre Real + Pendiente por comprar */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <Sparkles
              className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
              strokeWidth={1.9}
            />
            Saldo libre real
          </span>

          {loading ? (
            <div className="h-8 w-36 animate-pulse rounded-xl bg-[var(--bg-subtle)] sm:h-9 sm:w-40" />
          ) : (
            <p
              className={`truncate text-2xl font-bold tracking-tight tabular-nums sm:text-3xl ${
                isNegativeFree
                  ? 'text-[var(--expense-text)]'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {formatCurrency(freeBalance)}
            </p>
          )}
        </div>

        <div className="shrink-0 rounded-2xl border border-[var(--glass-border)] bg-[var(--accent-soft)] px-3 py-2 text-right shadow-[inset_0_1px_0_var(--glass-highlight)]">
          <span className="flex items-center justify-end gap-1 text-[11px] font-medium text-[var(--accent-text)] opacity-90">
            <ShoppingBag className="h-3 w-3 shrink-0" strokeWidth={1.8} />
            Por comprar
          </span>
          <p className="mt-0.5 text-xs font-bold tabular-nums text-[var(--accent-text)]">
            {formatCurrency(pendingTotal)}
          </p>
        </div>
      </div>

      {/* Desglose compacto: En caja / Pagos del mes / En bolsillos */}
      {!loading && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 font-medium text-[var(--text-primary)]">
            En caja: <strong>{formatCurrency(availableBalance)}</strong>
          </span>

          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[var(--text-secondary)]">
            Pagos del mes:{' '}
            <strong className="font-medium text-[var(--text-primary)]">
              {pendingSharedPayments > 0 ? '-' : ''}
              {formatCurrency(pendingSharedPayments)}
            </strong>
          </span>

          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[var(--text-secondary)]">
            En bolsillos:{' '}
            <strong className="font-medium text-[var(--text-primary)]">
              {totalInPockets > 0 ? '-' : ''}
              {formatCurrency(totalInPockets)}
            </strong>
          </span>

          {settlementSummary?.netBalance > 0 && settlementSummary?.debtor && (
            <button
              type="button"
              onClick={onOpenSettlements}
              className="liquid-glass-pill inline-flex items-center gap-1 px-2.5 py-0.5 font-semibold text-[var(--accent-text)]"
            >
              <HandCoins className="h-3 w-3 shrink-0" strokeWidth={2} />
              <span>
                {settlementSummary.debtor} debe{' '}
                {formatCurrency(settlementSummary.netBalance)}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Aviso sutil si los compromisos y bolsillos superan el saldo actual en caja */}
      {!loading && isNegativeFree && (
        <div className="flex items-center gap-2 rounded-2xl border border-[var(--error-border)] bg-[var(--error-bg)] px-3 py-2 text-[11px] text-[var(--error-text)]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          <span>
            Los pagos del mes y bolsillos superan el saldo actual en caja por{' '}
            <strong className="tabular-nums">
              {formatCurrency(Math.abs(freeBalance))}
            </strong>
            .
          </span>
        </div>
      )}

      {/* Acciones: + Aportar, Bolsillos y Movimientos */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <button
          type="button"
          onClick={onAddFunds}
          className="btn-primary min-w-[125px] flex-1 whitespace-nowrap px-3.5 py-2.5 text-xs"
        >
          <Plus className="h-4 w-4 shrink-0" strokeWidth={2.1} />
          <span>Aportar fondos</span>
        </button>

        <button
          type="button"
          onClick={onTogglePockets}
          aria-expanded={showPockets}
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2.5 text-xs font-medium transition-all duration-200 active:scale-[0.97] ${
            showPockets
              ? 'border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-[inset_0_1px_0_var(--glass-highlight)]'
              : 'btn-secondary'
          }`}
        >
          <span aria-hidden="true">🏦</span>
          <span>Bolsillos</span>
          {pocketsCount > 0 && !showPockets && (
            <span className="rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-text)]">
              {pocketsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleHistory}
          aria-expanded={showHistory}
          aria-label={showHistory ? 'Ocultar movimientos' : 'Ver movimientos'}
          title={showHistory ? 'Ocultar movimientos' : 'Ver movimientos'}
          className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-2.5 text-xs font-medium transition-all duration-200 active:scale-[0.97] ${
            showHistory
              ? 'border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-[inset_0_1px_0_var(--glass-highlight)]'
              : 'btn-secondary'
          }`}
        >
          <History className="h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span className="hidden sm:inline">
            {showHistory ? 'Ocultar' : 'Movimientos'}
          </span>
          {movementsCount > 0 && !showHistory && (
            <span className="rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-text)]">
              {movementsCount}
            </span>
          )}
          {showHistory ? (
            <ChevronUp className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
          )}
        </button>
      </div>
    </section>
  );
}
