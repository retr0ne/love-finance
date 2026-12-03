import { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  CreditCard,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { calculateSplitShare } from '../hooks/useHouseholdSettings';
import { formatCurrency } from '../utils/formatters';
import MonthlyClosingCard from './MonthlyClosingCard';
import SettlementCard from './SettlementCard';
import WrappedModal from './WrappedModal';

export default function StatsSection({
  stats,
  settings,
  splitSharedAmount,
  settlementProps,
  closingProps,
  wrappedSources,
  loading = false,
  onBack,
  onAddFunds,
  onOpenDetail,
  onRequestPayInstallment,
  onOpenSplitSettings,
}) {
  const [isWrappedOpen, setIsWrappedOpen] = useState(false);
  const { contributions, globalProgress, categoryStats, creditStats } = stats;
  const clampedExecutionBar = Math.min(100, Math.max(0, contributions.executionPercent));
  const dylanAgreedPct = settings?.dylan_percentage ?? 50;
  const annyAgreedPct = settings?.anny_percentage ?? 50;
  const computeSplit =
    splitSharedAmount ||
    ((amt) => calculateSplitShare(amt, dylanAgreedPct));
  const sharedCreditSplit = computeSplit(creditStats.monthlyByPayer.Conjunto);

  return (
    <div className="space-y-4">
      {/* Cabecera de la vista de estadísticas */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
            <BarChart3 className="h-4 w-4" strokeWidth={1.9} />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Estadísticas del hogar
            </h1>
            <p className="truncate text-[11px] text-[var(--text-secondary)]">
              Aportes, créditos y avance por categoría
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setIsWrappedOpen(true)}
            style={{
              background:
                'linear-gradient(135deg, #DC2626 0%, #E07A5F 60%, #F59E0B 100%)',
            }}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-[0.97]"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-100" strokeWidth={2} />
            <span>Wrapped</span>
          </button>

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="btn-secondary hidden shrink-0 px-3 py-1.5 text-xs sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
              Compras
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="h-28 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
            <div className="h-28 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
          </div>
          <div className="h-36 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
          <div className="h-56 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
        </div>
      ) : (
        <>
          {/* Bloque 0 — Cuadre de cuentas automático ("Quién le debe a quién") */}
          {settlementProps && (
            <SettlementCard
              entries={settlementProps.entries}
              netBalance={settlementProps.netBalance}
              debtor={settlementProps.debtor}
              creditor={settlementProps.creditor}
              settings={settings}
              splitSharedAmount={splitSharedAmount}
              loading={settlementProps.loading}
              onAddManualExpense={settlementProps.onAddManualExpense}
              onSettleDebt={settlementProps.onSettleDebt}
              onDeleteEntry={settlementProps.onDeleteEntry}
            />
          )}

          {/* Bloque 1 — Resumen rápido (2 tarjetas compactas en grid) */}
          <section className="grid grid-cols-2 gap-3">
            <div className="card flex min-w-0 flex-col justify-between space-y-2.5 p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-1">
                <span className="truncate text-[11px] font-medium text-[var(--text-secondary)]">
                  Progreso global
                </span>
                <ShoppingBag
                  className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                  strokeWidth={1.8}
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
                  {globalProgress.progressPercent}%
                </p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--accent-soft)]">
                  <div
                    style={{ width: `${globalProgress.progressPercent}%` }}
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                  />
                </div>
                <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {globalProgress.purchasedItems}
                  </span>{' '}
                  de {globalProgress.totalItems}{' '}
                  {globalProgress.totalItems === 1 ? 'objeto' : 'objetos'}
                </p>
              </div>
            </div>

            <div className="card flex min-w-0 flex-col justify-between space-y-2.5 p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-1">
                <span className="truncate text-[11px] font-medium text-[var(--text-secondary)]">
                  Ejecución
                </span>
                <Wallet
                  className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                  strokeWidth={1.8}
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
                  {contributions.executionPercent}%
                </p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--accent-soft)]">
                  <div
                    style={{ width: `${clampedExecutionBar}%` }}
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                  />
                </div>
                <p className="text-[11px] leading-snug tabular-nums text-[var(--text-secondary)]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {formatCurrency(contributions.totalSpent)}
                  </span>{' '}
                  de {formatCurrency(contributions.totalIncome)}
                </p>
              </div>
            </div>
          </section>

          {/* Bloque 2 — Aportes: Dylan vs Anny */}
          <section className="card space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users
                  className="h-4 w-4 text-[var(--text-secondary)]"
                  strokeWidth={1.8}
                />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Aportes · Dylan vs Anny
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenSplitSettings}
                  className="liquid-glass-pill inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--accent-text)]"
                >
                  <SlidersHorizontal className="h-2.5 w-2.5" strokeWidth={2} />
                  Acuerdo: {dylanAgreedPct}% / {annyAgreedPct}%
                </button>

                {contributions.totalIncome > 0 && (
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                    {formatCurrency(contributions.totalIncome)}
                  </span>
                )}
              </div>
            </div>

            {contributions.totalIncome === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 px-4 py-6 text-center">
                <p className="text-xs font-medium text-[var(--text-primary)]">
                  Aún no hay aportes registrados
                </p>
                <p className="mt-1 max-w-xs text-[11px] text-[var(--text-secondary)]">
                  Registra el primer ingreso al presupuesto para ver la
                  comparativa de aportes entre Dylan y Anny.
                </p>
                <button
                  type="button"
                  onClick={onAddFunds}
                  className="btn-primary mt-3.5 py-2 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                  Aportar fondos
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {/* Barra horizontal comparativa */}
                <div
                  role="img"
                  aria-label={`Dylan aportó ${contributions.dylanPercent}% y Anny ${contributions.annyPercent}%`}
                  className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]"
                >
                  {contributions.dylanPercent > 0 && (
                    <div
                      style={{
                        width: `${contributions.dylanPercent}%`,
                        backgroundColor: 'var(--bar-dylan)',
                      }}
                      className="h-full transition-all duration-300"
                    />
                  )}
                  {contributions.annyPercent > 0 && (
                    <div
                      style={{
                        width: `${contributions.annyPercent}%`,
                        backgroundColor: 'var(--bar-anny)',
                      }}
                      className="h-full transition-all duration-300"
                    />
                  )}
                </div>

                {/* Dos columnas limpias */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 p-3">
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: 'var(--bar-dylan)' }}
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                        />
                        Dylan
                      </span>
                      <span className="text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                        {contributions.dylanPercent}%
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-sm font-bold tabular-nums text-[var(--text-primary)]">
                      {formatCurrency(contributions.dylanTotal)}
                    </p>
                  </div>

                  <div className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 p-3">
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: 'var(--bar-anny)' }}
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                        />
                        Anny
                      </span>
                      <span className="text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                        {contributions.annyPercent}%
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-sm font-bold tabular-nums text-[var(--text-primary)]">
                      {formatCurrency(contributions.annyTotal)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Bloque 3 — Compras a crédito y cuotas mensuales */}
          <section className="card space-y-4 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CreditCard
                  className="h-4 w-4 text-[var(--text-secondary)]"
                  strokeWidth={1.8}
                />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Compras a crédito
                </h2>
              </div>

              {creditStats.totalCount > 0 && (
                <span className="shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-text)]">
                  {creditStats.activeCount > 0
                    ? `${creditStats.activeCount} ${
                        creditStats.activeCount === 1 ? 'activa' : 'activas'
                      }`
                    : 'Liquidadas'}
                </span>
              )}
            </div>

            {creditStats.totalCount === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-5 text-center">
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  No hay compras a crédito registradas.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Cuota mensual total activa + deuda restante */}
                <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-subtle)] p-3.5 shadow-[inset_0_1px_0_var(--glass-highlight)]">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Carga mensual activa
                  </span>
                  <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <p className="text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
                      {formatCurrency(creditStats.totalMonthly)}
                      <span className="ml-1 text-xs font-medium text-[var(--text-secondary)]">
                        / mes
                      </span>
                    </p>
                    <span className="text-[11px] tabular-nums text-[var(--text-secondary)]">
                      Deuda restante: {formatCurrency(creditStats.totalRemainingDebt)}
                    </span>
                  </div>
                </div>

                {/* Desglose por encargado (2+1 en 360px, 3 columnas en sm+) */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <div className="min-w-0 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-subtle)] p-3 shadow-[inset_0_1px_0_var(--glass-highlight)]">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: 'var(--bar-dylan)' }}
                        className="h-2 w-2 shrink-0 rounded-full"
                      />
                      Dylan
                    </span>
                    <p className="mt-1 truncate text-sm font-bold tabular-nums text-[var(--text-primary)]">
                      {formatCurrency(creditStats.monthlyByPayer.Dylan)}
                    </p>
                    <p className="text-[10px] text-[var(--text-secondary)]">
                      al mes
                    </p>
                  </div>

                  <div className="min-w-0 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-subtle)] p-3 shadow-[inset_0_1px_0_var(--glass-highlight)]">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: 'var(--bar-anny)' }}
                        className="h-2 w-2 shrink-0 rounded-full"
                      />
                      Anny
                    </span>
                    <p className="mt-1 truncate text-sm font-bold tabular-nums text-[var(--text-primary)]">
                      {formatCurrency(creditStats.monthlyByPayer.Anny)}
                    </p>
                    <p className="text-[10px] text-[var(--text-secondary)]">
                      al mes
                    </p>
                  </div>

                  <div className="col-span-2 min-w-0 rounded-2xl border border-[var(--glass-border)] bg-[var(--accent-soft)] p-3 shadow-[inset_0_1px_0_var(--glass-highlight)] sm:col-span-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-text)]">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent-primary)]"
                      />
                      Conjunto
                    </span>
                    <p className="mt-1 truncate text-sm font-bold tabular-nums text-[var(--text-primary)]">
                      {formatCurrency(creditStats.monthlyByPayer.Conjunto)}
                    </p>
                    <p className="text-[10px] leading-snug tabular-nums text-[var(--accent-text)] opacity-90">
                      {creditStats.monthlyByPayer.Conjunto > 0
                        ? `Dylan: ${formatCurrency(sharedCreditSplit.dylanShare)} · Anny: ${formatCurrency(sharedCreditSplit.annyShare)}`
                        : 'al mes'}
                    </p>
                  </div>
                </div>

                {/* Lista compacta de compras a crédito con avance de cuotas */}
                <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-1">
                  {creditStats.creditItems.map((item) => {
                    const emoji = item.categories?.emoji || '📦';
                    const totalInst = Number(item.installments) || 1;
                    const progressPct = Math.round(
                      (item.paidInstallments / totalInst) * 100
                    );

                    return (
                      <li
                        key={item.id}
                        className={`py-2.5 transition-opacity ${
                          item.isCompleted ? 'opacity-65' : ''
                        }`}
                      >
                        <div
                          onClick={() => onOpenDetail?.(item)}
                          className="cursor-pointer space-y-2 rounded-2xl px-1.5 py-1 transition hover:bg-[var(--bg-subtle)]"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                <span aria-hidden="true" className="mr-1.5">
                                  {emoji}
                                </span>
                                {item.name}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                                {item.payer || 'Conjunto'} ·{' '}
                                <strong className="font-medium text-[var(--text-primary)]">
                                  {item.paidInstallments}/{totalInst} cuotas
                                </strong>
                              </p>
                            </div>

                            <div className="shrink-0 text-right tabular-nums">
                              <p className="text-xs font-semibold text-[var(--text-primary)]">
                                {formatCurrency(item.monthlyPayment)}
                                <span className="font-normal text-[var(--text-secondary)]">
                                  /mes
                                </span>
                              </p>
                              <p className="text-[10px] text-[var(--text-secondary)]">
                                {item.isCompleted
                                  ? 'Deuda $0'
                                  : `Resta ${formatCurrency(item.remainingDebt)}`}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2.5">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--accent-soft)]">
                              <div
                                style={{
                                  width: `${progressPct}%`,
                                  backgroundColor: item.isCompleted
                                    ? 'var(--income-text)'
                                    : 'var(--accent-primary)',
                                }}
                                className="h-full rounded-full transition-all duration-300"
                              />
                            </div>

                            {item.isCompleted ? (
                              <span className="shrink-0 rounded-full bg-[var(--income-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--income-text)]">
                                Completado
                              </span>
                            ) : (
                              onRequestPayInstallment && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onRequestPayInstallment(item);
                                  }}
                                  className="liquid-glass-pill inline-flex shrink-0 items-center gap-1 px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent-text)]"
                                >
                                  <Plus className="h-3 w-3" strokeWidth={2.2} />
                                  Pagar cuota
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>

          {/* Bloque 4 — Progreso por categoría */}
          <section className="card space-y-4 p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Progreso por categoría
              </h2>
              <span className="text-[11px] text-[var(--text-secondary)]">
                {categoryStats.length} categorías
              </span>
            </div>

            <ul className="space-y-4">
              {categoryStats.map((category) => {
                const isEmpty = category.totalCount === 0;

                return (
                  <li
                    key={category.id}
                    className={`space-y-1.5 transition-opacity ${
                      isEmpty ? 'opacity-50' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="shrink-0 text-sm" aria-hidden="true">
                          {category.emoji}
                        </span>
                        <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                          {category.name}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5 text-xs tabular-nums">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {category.purchasedCount}/{category.totalCount}
                        </span>
                        <span className="text-[11px] text-[var(--text-secondary)]">
                          ({category.progressPercent}%)
                        </span>
                      </div>
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--accent-soft)]">
                      <div
                        style={{ width: `${category.progressPercent}%` }}
                        className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] tabular-nums text-[var(--text-secondary)]">
                      {isEmpty ? (
                        <span>Sin objetos registrados</span>
                      ) : (
                        <>
                          <span>
                            Gastado:{' '}
                            <strong className="font-medium text-[var(--text-primary)]">
                              {formatCurrency(category.spentAmount)}
                            </strong>
                          </span>
                          <span>
                            Pendiente:{' '}
                            <strong className="font-medium text-[var(--text-primary)]">
                              {formatCurrency(category.pendingBudget)}
                            </strong>
                          </span>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Bloque 5 — Cierre Mensual, Hogar Wrapped y Exportación (.csv) */}
          {closingProps && (
            <MonthlyClosingCard
              reportData={closingProps.reportData}
              selectedMonth={closingProps.selectedMonth}
              onMonthChange={closingProps.onMonthChange}
              onOpenWrapped={() => setIsWrappedOpen(true)}
              onNotify={closingProps.onNotify}
            />
          )}
        </>
      )}

      <WrappedModal
        isOpen={isWrappedOpen}
        onClose={() => setIsWrappedOpen(false)}
        initialMonth={closingProps?.selectedMonth}
        items={wrappedSources?.items}
        categories={wrappedSources?.categories}
        movements={wrappedSources?.movements}
        paymentLogs={wrappedSources?.paymentLogs}
        scheduledPayments={wrappedSources?.scheduledPayments}
        onNotify={closingProps?.onNotify}
      />
    </div>
  );
}
