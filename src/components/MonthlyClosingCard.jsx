import {
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Sparkles,
} from 'lucide-react';
import { shiftMonthPeriod } from '../hooks/useMonthlyReport';
import { formatCurrency } from '../utils/formatters';
import { exportMonthlyCSV } from '../utils/reportExporter';

export default function MonthlyClosingCard({
  reportData,
  selectedMonth,
  onMonthChange,
  onOpenWrapped,
  onNotify,
}) {
  if (!reportData) return null;

  const { monthLabel, income, payments, purchases, netMonthBalance } =
    reportData;
  const isPositiveBalance = netMonthBalance >= 0;

  function handleDownloadCsv() {
    try {
      exportMonthlyCSV(reportData, monthLabel);
      onNotify?.(`Excel CSV descargado (${reportData.period})`);
    } catch {
      onNotify?.('No se pudo generar el archivo CSV', 'info');
    }
  }

  return (
    <section className="liquid-glass space-y-4 p-4 sm:p-5">
      {/* Encabezado + selector compacto de mes */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarCheck2
            className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
            strokeWidth={1.9}
          />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Cierre mensual
          </h2>
        </div>

        <div className="liquid-glass-pill inline-flex items-center gap-1 p-1">
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonthPeriod(selectedMonth, -1))}
            aria-label="Mes anterior"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2} />
          </button>

          <span className="min-w-[114px] px-1.5 text-center text-xs font-semibold capitalize text-[var(--text-primary)]">
            {monthLabel}
          </span>

          <button
            type="button"
            onClick={() => onMonthChange(shiftMonthPeriod(selectedMonth, 1))}
            aria-label="Mes siguiente"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Grid limpio de 4 métricas del mes */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="min-w-0 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-subtle)] p-3 shadow-[inset_0_1px_0_var(--glass-highlight)]">
          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
            Ingresos
          </span>
          <p className="mt-0.5 truncate text-sm font-bold tabular-nums text-[var(--text-primary)] sm:text-base">
            {formatCurrency(income.total)}
          </p>
        </div>

        <div className="min-w-0 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-subtle)] p-3 shadow-[inset_0_1px_0_var(--glass-highlight)]">
          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
            Pagos fijos
          </span>
          <p className="mt-0.5 truncate text-sm font-bold tabular-nums text-[var(--text-primary)] sm:text-base">
            {formatCurrency(payments.total)}
          </p>
        </div>

        <div className="min-w-0 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-subtle)] p-3 shadow-[inset_0_1px_0_var(--glass-highlight)]">
          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
            Compras hogar
          </span>
          <p className="mt-0.5 truncate text-sm font-bold tabular-nums text-[var(--text-primary)] sm:text-base">
            {formatCurrency(purchases.total)}
          </p>
        </div>

        <div
          className={`min-w-0 rounded-2xl border p-3 shadow-[inset_0_1px_0_var(--glass-highlight)] ${
            isPositiveBalance
              ? 'border-[var(--glass-border)] bg-[var(--income-bg)]'
              : 'border-[var(--glass-border)] bg-[var(--expense-bg)]'
          }`}
        >
          <span
            className={`text-[11px] font-medium ${
              isPositiveBalance
                ? 'text-[var(--income-text)]'
                : 'text-[var(--expense-text)]'
            }`}
          >
            Balance del mes
          </span>
          <p
            className={`mt-0.5 truncate text-sm font-bold tabular-nums sm:text-base ${
              isPositiveBalance
                ? 'text-[var(--income-text)]'
                : 'text-[var(--expense-text)]'
            }`}
          >
            {isPositiveBalance && netMonthBalance > 0 ? '+' : ''}
            {formatCurrency(netMonthBalance)}
          </p>
        </div>
      </div>

      {/* Botones: Resumen Wrapped interactivo + Respaldo Excel (.csv) */}
      <div className="grid grid-cols-1 gap-2 pt-0.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={onOpenWrapped}
          style={{
            background:
              'linear-gradient(135deg, #DC2626 0%, #E07A5F 58%, #F59E0B 100%)',
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.38), 0 10px 24px -6px rgba(220, 38, 38, 0.45)',
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-bold text-white transition-all duration-200 hover:brightness-105 active:scale-[0.97]"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-100" strokeWidth={2.1} />
          <span className="truncate">✨ Ver Resumen Wrapped</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="liquid-glass-pill inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
        >
          <FileSpreadsheet
            className="h-3.5 w-3.5 shrink-0 text-[var(--income-text)]"
            strokeWidth={1.9}
          />
          <span className="truncate">Exportar Excel (.csv)</span>
        </button>
      </div>
    </section>
  );
}
