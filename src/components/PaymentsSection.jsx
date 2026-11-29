import { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  TrendingUp,
  X,
} from 'lucide-react';
import { calculateSplitShare } from '../hooks/useHouseholdSettings';
import {
  buildPeriodPayments,
  getCurrentPeriod,
  getDaysInPeriod,
  PAYMENT_CATEGORY_EMOJI,
} from '../hooks/usePayments';
import { formatCurrency, formatShortPeriodMonth } from '../utils/formatters';

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const monthTitleFormatter = new Intl.DateTimeFormat('es-CO', {
  month: 'long',
  year: 'numeric',
});

function shiftPeriod(period, deltaMonths) {
  const [y, m] = period.split('-').map(Number);
  const date = new Date(y, m - 1 + deltaMonths, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function formatPeriodLabel(period) {
  const [y, m] = period.split('-').map(Number);
  if (!y || !m) return period;
  return monthTitleFormatter.format(new Date(y, m - 1, 1));
}

export default function PaymentsSection({
  scheduledPayments = [],
  paymentLogs = [],
  settings,
  splitSharedAmount,
  loading = false,
  selectedPeriod,
  onPeriodChange,
  onOpenCreate,
  onOpenEdit,
  onRequestPay,
  onUnmarkPay,
}) {
  const [selectedDay, setSelectedDay] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedTrendId, setExpandedTrendId] = useState(null);
  const [confirmingUnmarkId, setConfirmingUnmarkId] = useState(null);
  const [revertingId, setRevertingId] = useState(null);

  const currentPeriod = getCurrentPeriod();
  const now = new Date();
  const todayNumber = now.getDate();
  const isCurrentMonth = selectedPeriod === currentPeriod;

  const { instances, summary } = useMemo(
    () => buildPeriodPayments(scheduledPayments, paymentLogs, selectedPeriod),
    [scheduledPayments, paymentLogs, selectedPeriod]
  );

  // Agrupación por día para pintar indicadores en el calendario
  const dayStatusMap = useMemo(() => {
    const map = new Map();
    for (const inst of instances) {
      const day = inst.effectiveDay;
      if (!map.has(day)) {
        map.set(day, []);
      }
      map.get(day).push(inst);
    }
    return map;
  }, [instances]);

  // Celdas del calendario (Lunes = columna 0)
  const calendarCells = useMemo(() => {
    const [year, month] = selectedPeriod.split('-').map(Number);
    const daysInMonth = getDaysInPeriod(selectedPeriod);
    const firstDayJs = new Date(year, month - 1, 1).getDay(); // 0=Dom..6=Sáb
    const mondayOffset = (firstDayJs + 6) % 7;

    const cells = [];
    for (let i = 0; i < mondayOffset; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push(day);
    }
    return cells;
  }, [selectedPeriod]);

  const filteredInstances = useMemo(() => {
    return instances.filter((inst) => {
      if (selectedDay !== null && inst.effectiveDay !== selectedDay) {
        return false;
      }
      if (statusFilter === 'pending' && inst.isPaid) return false;
      if (statusFilter === 'paid' && !inst.isPaid) return false;
      return true;
    });
  }, [instances, selectedDay, statusFilter]);

  const progressPercent =
    summary.totalCount > 0
      ? Math.round((summary.paidCount / summary.totalCount) * 100)
      : 0;

  const dylanPct = settings?.dylan_percentage ?? 50;
  const annyPct = settings?.anny_percentage ?? 50;
  const computeSplit =
    splitSharedAmount || ((amt) => calculateSplitShare(amt, dylanPct));

  const sharedPendingTotal = summary.pendingByPayer?.Conjunto || 0;
  const sharedMonthTotal = useMemo(() => {
    return instances.reduce((acc, inst) => {
      const effectivePayer = inst.isPaid
        ? inst.log?.payer || inst.payer
        : inst.payer;
      if (effectivePayer !== 'Conjunto') return acc;
      const val = inst.isPaid
        ? Number(inst.log?.actual_amount ?? inst.amount) || 0
        : Number(inst.amount) || 0;
      return acc + val;
    }, 0);
  }, [instances]);

  const sharedDisplayBase =
    sharedPendingTotal > 0 ? sharedPendingTotal : sharedMonthTotal;
  const sharedSplit = computeSplit(sharedDisplayBase);

  function handleChangeMonth(delta) {
    setSelectedDay(null);
    onPeriodChange(shiftPeriod(selectedPeriod, delta));
  }

  async function handleConfirmUnmark(inst) {
    setRevertingId(inst.id);
    await onUnmarkPay(inst, selectedPeriod);
    setRevertingId(null);
    setConfirmingUnmarkId(null);
  }

  return (
    <div className="space-y-4">
      {/* Cabecera de periodo + botón Nuevo pago */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="liquid-glass-pill inline-flex items-center gap-1 p-1">
          <button
            type="button"
            onClick={() => handleChangeMonth(-1)}
            aria-label="Mes anterior"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.9} />
          </button>

          <span className="min-w-[122px] px-1.5 text-center text-xs font-semibold capitalize text-[var(--text-primary)] sm:min-w-[136px]">
            {formatPeriodLabel(selectedPeriod)}
          </span>

          <button
            type="button"
            onClick={() => handleChangeMonth(1)}
            aria-label="Mes siguiente"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.9} />
          </button>

          {!isCurrentMonth && (
            <button
              type="button"
              onClick={() => {
                setSelectedDay(null);
                onPeriodChange(currentPeriod);
              }}
              className="mr-0.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[10px] font-semibold text-[var(--accent-text)] transition hover:opacity-90"
            >
              Hoy
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenCreate(selectedPeriod, selectedDay)}
          className="btn-primary shrink-0 px-3.5 py-2 text-xs"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
          Nuevo pago
        </button>
      </div>

      {/* Resumen mensual de pagos */}
      <section className="liquid-glass space-y-3 p-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0 space-y-0.5">
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">
              Pendiente del mes
            </span>
            <p className="truncate text-xl font-bold tracking-tight tabular-nums text-[var(--text-primary)] sm:text-2xl">
              {formatCurrency(summary.pendingTotal)}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {summary.pendingCount}{' '}
              {summary.pendingCount === 1 ? 'pago pendiente' : 'pagos pendientes'}
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-[var(--glass-border)] bg-[var(--accent-soft)] p-2.5 text-right shadow-[inset_0_1px_0_var(--glass-highlight)]">
            <span className="text-[11px] font-medium text-[var(--accent-text)] opacity-85">
              Pagado en el mes
            </span>
            <p className="mt-0.5 truncate text-sm font-bold tabular-nums text-[var(--accent-text)] sm:text-base">
              {formatCurrency(summary.paidTotal)}
            </p>
            <p className="text-[10px] tabular-nums text-[var(--accent-text)] opacity-80">
              {summary.paidCount} de {summary.totalCount} cubiertos
            </p>
          </div>
        </div>

        {summary.totalCount > 0 && (
          <div className="space-y-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--accent-soft)]">
              <div
                style={{ width: `${progressPercent}%` }}
                className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
              />
            </div>

            {sharedDisplayBase > 0 && (
              <p className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 border-t border-[var(--border-subtle)] pt-2 text-[11px] tabular-nums text-[var(--text-secondary)]">
                <span>
                  {sharedPendingTotal > 0
                    ? `Conjunto pendiente (${dylanPct}/${annyPct}):`
                    : `Total conjunto del mes (${dylanPct}/${annyPct}):`}
                </span>
                <span>
                  Dylan{' '}
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {formatCurrency(sharedSplit.dylanShare)}
                  </strong>{' '}
                  · Anny{' '}
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {formatCurrency(sharedSplit.annyShare)}
                  </strong>
                </span>
              </p>
            )}
          </div>
        )}
      </section>

      {/* Calendario interactivo mensual */}
      <section className="liquid-glass space-y-3 p-3.5 sm:p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <CalendarDays
              className="h-4 w-4 text-[var(--accent-primary)]"
              strokeWidth={1.9}
            />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Calendario de vencimientos
            </h2>
          </div>

          {selectedDay !== null && (
            <button
              type="button"
              onClick={() => setSelectedDay(null)}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-text)]"
            >
              Día {selectedDay}
              <X className="h-3 w-3" strokeWidth={2} />
            </button>
          )}
        </div>

        {/* Cabecera L - D */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((label, idx) => (
            <span
              key={idx}
              className="py-1 text-[10px] font-semibold text-[var(--text-secondary)]"
            >
              {label}
            </span>
          ))}
        </div>

        {/* Días del mes */}
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((day, index) => {
            if (day === null) {
              return <div key={`empty-${index}`} className="h-10" />;
            }

            const dayItems = dayStatusMap.get(day) || [];
            const isSelected = selectedDay === day;
            const isToday = isCurrentMonth && day === todayNumber;

            return (
              <button
                key={day}
                type="button"
                onClick={() =>
                  setSelectedDay((prev) => (prev === day ? null : day))
                }
                aria-pressed={isSelected}
                aria-label={`Día ${day}${
                  dayItems.length > 0 ? `, ${dayItems.length} pagos` : ''
                }`}
                className={`relative flex h-10 flex-col items-center justify-center rounded-xl text-xs tabular-nums transition ${
                  isSelected
                    ? 'bg-[var(--accent-primary)] font-semibold text-[var(--accent-on-primary)] shadow-subtle'
                    : isToday
                      ? 'border border-[var(--accent-primary)] bg-[var(--accent-soft)]/60 font-semibold text-[var(--text-primary)]'
                      : dayItems.length > 0
                        ? 'bg-[var(--bg-subtle)] font-medium text-[var(--text-primary)] hover:border hover:border-[var(--accent-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{day}</span>

                {dayItems.length > 0 && (
                  <span className="mt-0.5 flex items-center gap-0.5">
                    {dayItems.slice(0, 3).map((p) => {
                      const dotColor = isSelected
                        ? 'var(--accent-on-primary)'
                        : p.isPaid
                          ? 'var(--income-text)'
                          : p.isOverdue
                            ? 'var(--expense-text)'
                            : 'var(--accent-primary)';
                      return (
                        <span
                          key={p.id}
                          style={{ backgroundColor: dotColor }}
                          className="h-1.5 w-1.5 rounded-full"
                        />
                      );
                    })}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Leyenda compacta */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-[var(--border-subtle)] pt-2.5 text-[10px] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1">
            <span
              style={{ backgroundColor: 'var(--accent-primary)' }}
              className="h-1.5 w-1.5 rounded-full"
            />
            Pendiente
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              style={{ backgroundColor: 'var(--expense-text)' }}
              className="h-1.5 w-1.5 rounded-full"
            />
            Vencido
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              style={{ backgroundColor: 'var(--income-text)' }}
              className="h-1.5 w-1.5 rounded-full"
            />
            Pagado
          </span>
        </div>
      </section>

      {/* Filtros rápidos de estado + lista de pagos */}
      <section className="space-y-3">
        <div className="liquid-glass grid grid-cols-3 rounded-full p-1">
          {[
            { id: 'all', label: `Todos (${summary.totalCount})` },
            { id: 'pending', label: `Pendientes (${summary.pendingCount})` },
            { id: 'paid', label: `Pagados (${summary.paidCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-full px-2 py-1.5 text-xs font-medium transition-all duration-200 active:scale-[0.97] ${
                statusFilter === tab.id
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-2.5">
            <div className="h-20 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
            <div className="h-20 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
          </div>
        ) : filteredInstances.length === 0 ? (
          <div className="liquid-glass flex flex-col items-center justify-center px-5 py-9 text-center">
            <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
              <CalendarDays className="h-5 w-5" strokeWidth={1.8} />
            </div>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {selectedDay !== null
                ? `Sin pagos para el día ${selectedDay}`
                : 'No hay pagos en esta vista'}
            </p>
            <p className="mt-1 max-w-xs text-xs text-[var(--text-secondary)]">
              {selectedDay !== null
                ? 'Selecciona otro día del calendario o agrega un pago en esta fecha.'
                : 'Programa servicios fijos mensuales (arriendo, luz, internet) o pagos únicos.'}
            </p>
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
              {selectedDay !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedDay(null)}
                  className="btn-secondary py-2 text-xs"
                >
                  Ver todo el mes
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenCreate(selectedPeriod, selectedDay)}
                className="btn-primary py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                Programar pago
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredInstances.map((inst) => {
              const emoji = PAYMENT_CATEGORY_EMOJI[inst.category] || '📌';
              const isConfirmingRevert = confirmingUnmarkId === inst.id;
              const isReverting = revertingId === inst.id;
              const displayedAmount = inst.isPaid
                ? inst.log?.actual_amount ?? inst.amount
                : inst.amount;
              const displayedPayer = inst.isPaid
                ? inst.log?.payer || inst.payer
                : inst.payer;
              const hasTrendChart =
                inst.frequency === 'mensual' && (inst.history?.length || 0) >= 2;
              const isTrendExpanded = expandedTrendId === inst.id;
              const maxHistoryAmount = hasTrendChart
                ? Math.max(...inst.history.map((h) => h.actual_amount), 1)
                : 1;

              return (
                <article
                  key={inst.id}
                  className={`liquid-glass-dense card-hover space-y-2.5 p-4 ${
                    inst.isPaid ? 'opacity-90' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={inst.isPaid}
                      aria-label={
                        inst.isPaid
                          ? `Revertir pago de ${inst.title}`
                          : `Registrar pago de ${inst.title}`
                      }
                      onClick={() => {
                        if (inst.isPaid) {
                          setConfirmingUnmarkId(inst.id);
                        } else {
                          onRequestPay(inst, selectedPeriod, formatPeriodLabel(selectedPeriod));
                        }
                      }}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                        inst.isPaid
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                          : 'border-[var(--text-secondary)]/45 bg-[var(--bg-input)] hover:border-[var(--accent-primary)]'
                      }`}
                    >
                      {inst.isPaid && <Check className="h-3 w-3" strokeWidth={2.8} />}
                    </button>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3
                          className={`truncate text-sm font-medium ${
                            inst.isPaid
                              ? 'text-[var(--text-secondary)] line-through'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          <span aria-hidden="true" className="mr-1.5">
                            {emoji}
                          </span>
                          {inst.title}
                        </h3>

                        <div className="shrink-0 text-right">
                          <span className="block text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                            {formatCurrency(displayedAmount)}
                          </span>

                          {inst.isPaid && inst.variationPercent !== null && (
                            <div className="mt-0.5 flex items-center justify-end gap-1">
                              <span
                                className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                                  inst.variationPercent > 0
                                    ? 'bg-[var(--expense-bg)] text-[var(--expense-text)]'
                                    : inst.variationPercent < 0
                                      ? 'bg-[var(--income-bg)] text-[var(--income-text)]'
                                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                                }`}
                              >
                                {inst.variationPercent > 0
                                  ? `↑ +${inst.variationPercent}%`
                                  : inst.variationPercent < 0
                                    ? `↓ ${inst.variationPercent}%`
                                    : '= 0%'}
                              </span>
                              <span className="text-[9px] text-[var(--text-secondary)]">
                                vs mes ant.
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                        <span>
                          {inst.frequency === 'mensual'
                            ? `Día ${inst.effectiveDay} de cada mes`
                            : `Único · Día ${inst.effectiveDay}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Paga: {displayedPayer}</span>

                        {inst.isPaid ? (
                          <span className="rounded-md bg-[var(--income-bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--income-text)]">
                            Pagado
                          </span>
                        ) : inst.isOverdue ? (
                          <span className="rounded-md bg-[var(--expense-bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--expense-text)]">
                            Vencido
                          </span>
                        ) : inst.isDueToday ? (
                          <span className="rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-text)]">
                            Vence hoy
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* Mini gráfico de barras de tendencia (últimos 6 meses) */}
                  {hasTrendChart && isTrendExpanded && (
                    <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[var(--text-primary)]">
                          Histórico últimos {inst.history.length} meses
                        </span>
                        <span className="tabular-nums text-[var(--text-secondary)]">
                          Pico: {formatCurrency(maxHistoryAmount)}
                        </span>
                      </div>

                      <div className="grid grid-cols-6 items-end gap-1.5 pt-2">
                        {inst.history.map((point) => {
                          const ratioPct = Math.max(
                            14,
                            Math.round((point.actual_amount / maxHistoryAmount) * 100)
                          );
                          const isPeak = point.actual_amount === maxHistoryAmount;

                          return (
                            <div
                              key={point.period}
                              className="flex min-w-0 flex-col items-center gap-1"
                            >
                              <span
                                className={`max-w-full truncate text-[9px] tabular-nums ${
                                  isPeak
                                    ? 'font-bold text-[var(--accent-text)]'
                                    : 'text-[var(--text-secondary)]'
                                }`}
                              >
                                {formatCurrency(point.actual_amount)}
                              </span>

                              <div className="flex h-16 w-full items-end justify-center rounded-xl bg-[var(--bg-card)]/60 p-1">
                                <div
                                  style={{ height: `${ratioPct}%` }}
                                  className={`w-full rounded-lg transition-all duration-300 ${
                                    isPeak
                                      ? 'bg-[var(--accent-primary)] shadow-sm'
                                      : 'bg-[var(--accent-primary)]/50'
                                  }`}
                                />
                              </div>

                              <span
                                className={`text-[10px] capitalize ${
                                  isPeak
                                    ? 'font-semibold text-[var(--text-primary)]'
                                    : 'text-[var(--text-secondary)]'
                                }`}
                              >
                                {formatShortPeriodMonth(point.period)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {isConfirmingRevert ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2">
                      <span className="text-[11px] font-medium text-[var(--text-primary)]">
                        ¿Revertir este pago del mes?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isReverting}
                          onClick={() => setConfirmingUnmarkId(null)}
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]"
                        >
                          No
                        </button>
                        <button
                          type="button"
                          disabled={isReverting}
                          onClick={() => handleConfirmUnmark(inst)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-on-primary)] disabled:opacity-50"
                        >
                          {isReverting && (
                            <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2} />
                          )}
                          Sí, revertir
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenEdit(inst)}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                        >
                          <Pencil className="h-3 w-3" strokeWidth={1.8} />
                          <span>Editar</span>
                        </button>

                        {hasTrendChart && (
                          <button
                            type="button"
                            aria-expanded={isTrendExpanded}
                            onClick={() =>
                              setExpandedTrendId((prev) =>
                                prev === inst.id ? null : inst.id
                              )
                            }
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                              isTrendExpanded
                                ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                                : 'liquid-glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <TrendingUp className="h-3 w-3" strokeWidth={1.9} />
                            <span>Histórico</span>
                          </button>
                        )}
                      </div>

                      {!inst.isPaid ? (
                        <button
                          type="button"
                          onClick={() =>
                            onRequestPay(
                              inst,
                              selectedPeriod,
                              formatPeriodLabel(selectedPeriod)
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-text)] shadow-[inset_0_1px_0_var(--glass-highlight)] transition-all duration-200 hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-on-primary)] active:scale-[0.97]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                          <span>Registrar pago</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmingUnmarkId(inst.id)}
                          className="liquid-glass-pill inline-flex items-center gap-1 px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          <RotateCcw className="h-3 w-3" strokeWidth={1.9} />
                          <span>Desmarcar</span>
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
