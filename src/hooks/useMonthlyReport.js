import { useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { getCurrentPeriod } from './usePayments';

const monthLabelFormatter = new Intl.DateTimeFormat('es-CO', {
  month: 'long',
  year: 'numeric',
});

export function formatMonthPeriodLabel(period) {
  if (!period) return '';
  const [y, m] = period.split('-').map(Number);
  if (!y || !m) return period;
  const raw = monthLabelFormatter.format(new Date(y, m - 1, 1));
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function shiftMonthPeriod(period, delta) {
  const [y, m] = (period || getCurrentPeriod()).split('-').map(Number);
  const next = new Date(y, m - 1 + delta, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
}

function getLocalPeriodFromTimestamp(dateInput) {
  if (!dateInput) return '';
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Agrupa todos los movimientos, pagos fijos, compras del hogar, bolsillos y cuadre
 * para un mes 'YYYY-MM' específico.
 */
export function useMonthlyReport({
  selectedMonth,
  movements = [],
  items = [],
  scheduledPayments = [],
  paymentLogs = [],
  pockets = [],
  totalInPockets = 0,
  availableBalance = 0,
  freeBalance = 0,
  householdSettings = null,
  settlementSummary = null,
}) {
  const period = selectedMonth || getCurrentPeriod();
  const [extraPeriodLogs, setExtraPeriodLogs] = useState([]);

  // Si el usuario consulta un mes histórico fuera de la ventana en memoria de paymentLogs, lo consulta silenciosamente
  useEffect(() => {
    let cancelled = false;
    const hasInMemory = (paymentLogs || []).some((l) => l.period === period);

    if (hasInMemory || !isSupabaseConfigured) {
      setExtraPeriodLogs([]);
      return;
    }

    supabase
      .from('payment_logs')
      .select('*')
      .eq('period', period)
      .then(({ data }) => {
        if (!cancelled) {
          setExtraPeriodLogs(data || []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setExtraPeriodLogs([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [period, paymentLogs]);

  return useMemo(() => {
    const monthLabel = formatMonthPeriodLabel(period);

    const scheduledMap = new Map();
    for (const sp of scheduledPayments || []) {
      scheduledMap.set(sp.id, sp);
    }

    const itemsMap = new Map();
    for (const item of items || []) {
      itemsMap.set(item.id, item);
    }

    // 1. Pagos registrados del mes seleccionado
    const combinedLogsMap = new Map();
    for (const log of [...extraPeriodLogs, ...(paymentLogs || [])]) {
      if (log.period === period) {
        combinedLogsMap.set(log.id, log);
      }
    }

    const linkedPaymentMovementIds = new Set();
    const paymentRows = [];
    let paymentsTotal = 0;

    for (const log of combinedLogsMap.values()) {
      if (log.movement_id) {
        linkedPaymentMovementIds.add(log.movement_id);
      }
      const parent = scheduledMap.get(log.payment_id);
      const amount = Number(log.actual_amount) || 0;
      paymentsTotal += amount;

      paymentRows.push({
        id: log.id,
        date: log.paid_at || log.created_at || `${period}-01`,
        category: parent?.category || 'Otros',
        title: parent?.title || 'Pago registrado',
        payer: log.payer || parent?.payer || 'Conjunto',
        amount,
        deductedFromBudget: Boolean(log.movement_id),
      });
    }

    paymentRows.sort((a, b) => new Date(a.date) - new Date(b.date));

    // 2. Movimientos de presupuesto en el mes seleccionado
    const monthMovements = (movements || []).filter(
      (mv) => getLocalPeriodFromTimestamp(mv.created_at) === period
    );

    let incomeTotal = 0;
    let dylanIncome = 0;
    let annyIncome = 0;
    const incomeRows = [];

    const purchaseRows = [];
    let purchasesTotal = 0;
    const movementCoveredItemIds = new Set();

    for (const mv of monthMovements) {
      const amount = Number(mv.amount) || 0;
      const authorName = mv.profiles?.name || 'Hogar';
      const normalizedAuthor = authorName.trim().toLowerCase();

      if (mv.type === 'ingreso') {
        incomeTotal += amount;
        if (normalizedAuthor === 'dylan') dylanIncome += amount;
        else if (normalizedAuthor === 'anny') annyIncome += amount;

        incomeRows.push({
          id: mv.id,
          date: mv.created_at,
          author: authorName,
          note: mv.note || 'Aporte al presupuesto',
          amount,
        });
      } else if (mv.type === 'compra') {
        // Excluimos los movimientos ya contabilizados en Pagos Fijos para no duplicar totales
        if (linkedPaymentMovementIds.has(mv.id)) {
          continue;
        }

        if (mv.item_id) {
          movementCoveredItemIds.add(mv.item_id);
        }

        const linkedItem = mv.item_id ? itemsMap.get(mv.item_id) : null;
        purchasesTotal += amount;

        purchaseRows.push({
          id: mv.id,
          date: mv.created_at,
          concept:
            mv.note ||
            (linkedItem ? `Compra: ${linkedItem.name}` : 'Compra del hogar'),
          payer: linkedItem?.payer || authorName,
          registeredBy: authorName,
          amount,
          fromBudget: true,
        });
      }
    }

    // Incluye objetos comprados en ese mes sin descuento de caja para que el reporte sea íntegro
    for (const item of items || []) {
      if (
        item.is_purchased &&
        !movementCoveredItemIds.has(item.id) &&
        getLocalPeriodFromTimestamp(item.created_at) === period
      ) {
        const val =
          item.payment_method === 'credito' && Number(item.installments) > 0
            ? Math.round(
                (Number(item.actual_price ?? item.budget) || 0) /
                  Number(item.installments)
              )
            : Number(item.actual_price ?? item.budget) || 0;

        purchasesTotal += val;
        purchaseRows.push({
          id: `item-${item.id}`,
          date: item.created_at,
          concept: `${item.name} (pago externo a caja)`,
          payer: item.payer || 'Conjunto',
          registeredBy: item.purchased_by_profile?.name || 'Hogar',
          amount: val,
          fromBudget: false,
        });
      }
    }

    purchaseRows.sort((a, b) => new Date(a.date) - new Date(b.date));

    const dylanIncomePct =
      incomeTotal > 0 ? Math.round((dylanIncome / incomeTotal) * 100) : 0;
    const annyIncomePct =
      incomeTotal > 0
        ? dylanIncome + annyIncome === incomeTotal
          ? Math.max(0, 100 - dylanIncomePct)
          : Math.round((annyIncome / incomeTotal) * 100)
        : 0;

    const totalMonthOutflow = paymentsTotal + purchasesTotal;
    const netMonthBalance = incomeTotal - totalMonthOutflow;

    return {
      period,
      monthLabel,
      income: {
        total: incomeTotal,
        dylan: dylanIncome,
        anny: annyIncome,
        dylanPercent: dylanIncomePct,
        annyPercent: annyIncomePct,
        rows: incomeRows,
      },
      payments: {
        total: paymentsTotal,
        rows: paymentRows,
      },
      purchases: {
        total: purchasesTotal,
        rows: purchaseRows,
      },
      monthMovements,
      totalMonthOutflow,
      netMonthBalance,
      snapshot: {
        availableBalance,
        freeBalance,
        totalInPockets,
        pockets: pockets || [],
        dylanAgreedPct: householdSettings?.dylan_percentage ?? 50,
        annyAgreedPct: householdSettings?.anny_percentage ?? 50,
        splitMode: householdSettings?.split_mode || 'equal',
        settlement: settlementSummary || {
          netBalance: 0,
          debtor: null,
          creditor: null,
        },
      },
    };
  }, [
    period,
    movements,
    items,
    scheduledPayments,
    paymentLogs,
    extraPeriodLogs,
    pockets,
    totalInPockets,
    availableBalance,
    freeBalance,
    householdSettings,
    settlementSummary,
  ]);
}
