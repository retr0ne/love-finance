import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export const PAYMENT_CATEGORIES = [
  { value: 'Vivienda', emoji: '🏠' },
  { value: 'Luz', emoji: '💡' },
  { value: 'Agua', emoji: '💧' },
  { value: 'Gas', emoji: '🔥' },
  { value: 'Internet', emoji: '🌐' },
  { value: 'Mercado', emoji: '🛒' },
  { value: 'Suscripciones', emoji: '📺' },
  { value: 'Transporte', emoji: '🚌' },
  { value: 'Otros', emoji: '📌' },
];

export const PAYMENT_CATEGORY_EMOJI = Object.fromEntries(
  PAYMENT_CATEGORIES.map((c) => [c.value, c.emoji])
);

export function getCurrentPeriod() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function shiftPeriodString(period, deltaMonths) {
  const [y, m] = (period || '').split('-').map(Number);
  if (!y || !m) return period;
  const date = new Date(y, m - 1 + deltaMonths, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function getDaysInPeriod(period) {
  const [yearStr, monthStr] = (period || '').split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return 30;
  return new Date(year, month, 0).getDate();
}

/**
 * Construye las instancias de pagos de un periodo 'YYYY-MM' incluyendo
 * comparativa con el mes anterior (previousMonthAmount, variationPercent)
 * y el historial cronológico de hasta los últimos 6 registros.
 */
export function buildPeriodPayments(
  scheduledPayments = [],
  paymentLogs = [],
  period,
  todayDateStr = null
) {
  const daysInMonth = getDaysInPeriod(period);
  const prevPeriod = shiftPeriodString(period, -1);
  const sixMonthsStart = shiftPeriodString(period, -5);

  const logsByPaymentAndPeriod = new Map();
  const allLogsByPayment = new Map();

  for (const log of paymentLogs || []) {
    logsByPaymentAndPeriod.set(`${log.payment_id}:${log.period}`, log);
    if (!allLogsByPayment.has(log.payment_id)) {
      allLogsByPayment.set(log.payment_id, []);
    }
    allLogsByPayment.get(log.payment_id).push(log);
  }

  const now = new Date();
  const todayStr =
    todayDateStr ||
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;

  const instances = [];

  for (const payment of scheduledPayments || []) {
    const existingLog =
      logsByPaymentAndPeriod.get(`${payment.id}:${period}`) || null;

    if (!payment.is_active && !existingLog) {
      continue;
    }

    let effectiveDay = null;
    let effectiveDateStr = null;

    if (payment.frequency === 'mensual') {
      const rawDay = Number(payment.due_day) || 1;
      effectiveDay = Math.min(Math.max(1, rawDay), daysInMonth);
      effectiveDateStr = `${period}-${String(effectiveDay).padStart(2, '0')}`;
    } else if (payment.frequency === 'unico') {
      if (!payment.due_date || payment.due_date.slice(0, 7) !== period) {
        continue;
      }
      effectiveDay = Number(payment.due_date.slice(8, 10)) || 1;
      effectiveDateStr = payment.due_date.slice(0, 10);
    } else {
      continue;
    }

    const isPaid = Boolean(existingLog);
    const isOverdue = !isPaid && effectiveDateStr < todayStr;
    const isDueToday = !isPaid && effectiveDateStr === todayStr;

    // Histórico y comparativa mes a mes para pagos mensuales
    let previousMonthAmount = null;
    let variationPercent = null;
    let history = [];

    if (payment.frequency === 'mensual') {
      const prevLog =
        logsByPaymentAndPeriod.get(`${payment.id}:${prevPeriod}`) || null;
      if (prevLog && prevLog.actual_amount !== null && prevLog.actual_amount !== undefined) {
        previousMonthAmount = Number(prevLog.actual_amount) || 0;
      }

      if (isPaid && previousMonthAmount !== null && previousMonthAmount > 0) {
        const currentActual = Number(existingLog.actual_amount) || 0;
        variationPercent = Math.round(
          ((currentActual - previousMonthAmount) / previousMonthAmount) * 100
        );
      }

      const paymentHistoryLogs = (allLogsByPayment.get(payment.id) || [])
        .filter((l) => l.period >= sixMonthsStart && l.period <= period)
        .sort((a, b) => a.period.localeCompare(b.period))
        .slice(-6);

      history = paymentHistoryLogs.map((l) => ({
        period: l.period,
        actual_amount: Number(l.actual_amount) || 0,
      }));
    }

    instances.push({
      ...payment,
      effectiveDay,
      effectiveDateStr,
      isPaid,
      isOverdue,
      isDueToday,
      log: existingLog,
      previousMonthAmount,
      variationPercent,
      history,
    });
  }

  instances.sort((a, b) => {
    if (a.isPaid !== b.isPaid) {
      return a.isPaid ? 1 : -1;
    }
    if (a.effectiveDay !== b.effectiveDay) {
      return a.effectiveDay - b.effectiveDay;
    }
    return a.title.localeCompare(b.title);
  });

  let pendingTotal = 0;
  let paidTotal = 0;
  let pendingCount = 0;
  let paidCount = 0;

  const pendingByPayer = { Dylan: 0, Anny: 0, Conjunto: 0 };

  for (const inst of instances) {
    if (inst.isPaid) {
      paidCount += 1;
      paidTotal += Number(inst.log?.actual_amount ?? inst.amount) || 0;
    } else {
      pendingCount += 1;
      const amt = Number(inst.amount) || 0;
      pendingTotal += amt;
      if (inst.payer in pendingByPayer) {
        pendingByPayer[inst.payer] += amt;
      }
    }
  }

  return {
    instances,
    summary: {
      totalCount: instances.length,
      pendingCount,
      paidCount,
      pendingTotal,
      paidTotal,
      pendingByPayer,
    },
  };
}

export function usePayments({ selectedPeriod, onBudgetChange } = {}) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [scheduledPayments, setScheduledPayments] = useState([]);
  const [paymentLogs, setPaymentLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const hasLoadedOnceRef = useRef(false);

  const activePeriod = selectedPeriod || getCurrentPeriod();

  const refreshPayments = useCallback(
    async ({ silent = false } = {}) => {
      if (!userId || !isSupabaseConfigured) {
        setScheduledPayments([]);
        setPaymentLogs([]);
        hasLoadedOnceRef.current = false;
        setLoading(false);
        return;
      }

      const showLoader = !silent && !hasLoadedOnceRef.current;
      if (showLoader) {
        setLoading(true);
      }
      setError(null);

      try {
        const currentPeriod = getCurrentPeriod();
        const startForSelected = shiftPeriodString(activePeriod, -6);
        const startForCurrent = shiftPeriodString(currentPeriod, -6);
        const minPeriod =
          startForSelected < startForCurrent ? startForSelected : startForCurrent;
        const maxPeriod =
          activePeriod > currentPeriod ? activePeriod : currentPeriod;

        const [paymentsRes, logsRes] = await Promise.all([
          supabase
            .from('scheduled_payments')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('payment_logs')
            .select('*')
            .gte('period', minPeriod)
            .lte('period', maxPeriod)
            .order('period', { ascending: false }),
        ]);

        if (paymentsRes.error) throw paymentsRes.error;
        if (logsRes.error) throw logsRes.error;

        hasLoadedOnceRef.current = true;
        setScheduledPayments(paymentsRes.data || []);
        setPaymentLogs(logsRes.data || []);
      } catch (err) {
        setError(err.message || 'No se pudieron cargar los pagos programados.');
      } finally {
        if (showLoader) {
          setLoading(false);
        }
      }
    },
    [userId, activePeriod]
  );

  useEffect(() => {
    refreshPayments();
  }, [refreshPayments]);

  const createPayment = useCallback(
    async ({
      title,
      category,
      amount,
      frequency,
      due_day,
      due_date,
      payer = 'Conjunto',
    }) => {
      if (!user) {
        return { data: null, error: new Error('Sesión no iniciada.') };
      }

      const trimmedTitle = title?.trim();
      if (!trimmedTitle) {
        return { data: null, error: new Error('Ingresa el nombre del pago.') };
      }

      const numericAmount = Math.round(Number(amount));
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return { data: null, error: new Error('Ingresa un monto estimado mayor a cero.') };
      }

      const validFrequency = frequency === 'unico' ? 'unico' : 'mensual';
      const parsedDay =
        validFrequency === 'mensual' ? Math.round(Number(due_day)) : null;

      if (
        validFrequency === 'mensual' &&
        (!Number.isFinite(parsedDay) || parsedDay < 1 || parsedDay > 31)
      ) {
        return {
          data: null,
          error: new Error('El día de vencimiento debe estar entre 1 y 31.'),
        };
      }

      if (validFrequency === 'unico' && !due_date) {
        return {
          data: null,
          error: new Error('Selecciona la fecha para el pago único.'),
        };
      }

      const { data, error: insertError } = await supabase
        .from('scheduled_payments')
        .insert({
          title: trimmedTitle,
          category: category || 'Otros',
          amount: numericAmount,
          frequency: validFrequency,
          due_day: validFrequency === 'mensual' ? parsedDay : null,
          due_date: validFrequency === 'unico' ? due_date : null,
          payer: ['Dylan', 'Anny', 'Conjunto'].includes(payer) ? payer : 'Conjunto',
          is_active: true,
          created_by: user.id,
        })
        .select('*')
        .single();

      if (insertError) {
        return { data: null, error: insertError };
      }

      setScheduledPayments((prev) => [data, ...prev]);
      return { data, error: null };
    },
    [user]
  );

  const updatePayment = useCallback(
    async (
      paymentId,
      {
        title,
        category,
        amount,
        frequency,
        due_day,
        due_date,
        payer = 'Conjunto',
        is_active = true,
      }
    ) => {
      const trimmedTitle = title?.trim();
      if (!trimmedTitle) {
        return { data: null, error: new Error('Ingresa el nombre del pago.') };
      }

      const numericAmount = Math.round(Number(amount));
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return { data: null, error: new Error('Ingresa un monto estimado mayor a cero.') };
      }

      const validFrequency = frequency === 'unico' ? 'unico' : 'mensual';
      const parsedDay =
        validFrequency === 'mensual' ? Math.round(Number(due_day)) : null;

      if (
        validFrequency === 'mensual' &&
        (!Number.isFinite(parsedDay) || parsedDay < 1 || parsedDay > 31)
      ) {
        return {
          data: null,
          error: new Error('El día de vencimiento debe estar entre 1 y 31.'),
        };
      }

      if (validFrequency === 'unico' && !due_date) {
        return {
          data: null,
          error: new Error('Selecciona la fecha para el pago único.'),
        };
      }

      const { data, error: updateError } = await supabase
        .from('scheduled_payments')
        .update({
          title: trimmedTitle,
          category: category || 'Otros',
          amount: numericAmount,
          frequency: validFrequency,
          due_day: validFrequency === 'mensual' ? parsedDay : null,
          due_date: validFrequency === 'unico' ? due_date : null,
          payer: ['Dylan', 'Anny', 'Conjunto'].includes(payer) ? payer : 'Conjunto',
          is_active,
        })
        .eq('id', paymentId)
        .select('*')
        .single();

      if (updateError) {
        return { data: null, error: updateError };
      }

      setScheduledPayments((prev) =>
        prev.map((item) => (item.id === paymentId ? data : item))
      );
      return { data, error: null };
    },
    []
  );

  const deletePayment = useCallback(
    async (paymentId) => {
      const { data: allLogsForPayment } = await supabase
        .from('payment_logs')
        .select('movement_id')
        .eq('payment_id', paymentId);

      const movementIds = (allLogsForPayment || [])
        .map((l) => l.movement_id)
        .filter(Boolean);

      if (movementIds.length > 0) {
        await supabase
          .from('budget_movements')
          .delete()
          .in('id', movementIds);
      }

      const { error: deleteError } = await supabase
        .from('scheduled_payments')
        .delete()
        .eq('id', paymentId);

      if (deleteError) {
        return { error: deleteError };
      }

      setScheduledPayments((prev) => prev.filter((p) => p.id !== paymentId));
      setPaymentLogs((prev) => prev.filter((l) => l.payment_id !== paymentId));

      if (movementIds.length > 0 && onBudgetChange) {
        await onBudgetChange();
      }

      return { error: null };
    },
    [onBudgetChange]
  );

  const markPaymentAsPaid = useCallback(
    async (
      payment,
      period,
      { actualAmount, payer = 'Conjunto', deductFromBudget = true }
    ) => {
      if (!user) {
        return { data: null, error: new Error('Sesión no iniciada.') };
      }

      const numericAmount = Math.round(Number(actualAmount));
      if (!Number.isFinite(numericAmount) || numericAmount < 0) {
        return {
          data: null,
          error: new Error('Ingresa un monto real pagado válido.'),
        };
      }

      const validPayer = ['Dylan', 'Anny', 'Conjunto'].includes(payer)
        ? payer
        : 'Conjunto';

      let createdMovementId = null;

      if (deductFromBudget) {
        const note = `Pago (${period} · ${validPayer}): ${payment.title}`;
        const { data: movementData, error: movementError } = await supabase
          .from('budget_movements')
          .insert({
            user_id: user.id,
            type: 'compra',
            amount: numericAmount,
            note,
          })
          .select('id')
          .single();

        if (movementError) {
          return { data: null, error: movementError };
        }

        createdMovementId = movementData.id;
      }

      const { data: logData, error: logError } = await supabase
        .from('payment_logs')
        .upsert(
          {
            payment_id: payment.id,
            period,
            actual_amount: numericAmount,
            payer: validPayer,
            paid_by: user.id,
            movement_id: createdMovementId,
          },
          { onConflict: 'payment_id,period' }
        )
        .select('*')
        .single();

      if (logError) {
        if (createdMovementId) {
          await supabase
            .from('budget_movements')
            .delete()
            .eq('id', createdMovementId);
        }
        return { data: null, error: logError };
      }

      setPaymentLogs((prev) => {
        const withoutOld = prev.filter(
          (l) => !(l.payment_id === payment.id && l.period === period)
        );
        return [logData, ...withoutOld];
      });

      if (deductFromBudget && onBudgetChange) {
        await onBudgetChange();
      }

      return { data: logData, error: null };
    },
    [user, onBudgetChange]
  );

  const unmarkPaymentAsPaid = useCallback(
    async (payment, period) => {
      const targetLog = paymentLogs.find(
        (l) => l.payment_id === payment.id && l.period === period
      );

      const { error: deleteLogError } = await supabase
        .from('payment_logs')
        .delete()
        .eq('payment_id', payment.id)
        .eq('period', period);

      if (deleteLogError) {
        return { error: deleteLogError };
      }

      if (targetLog?.movement_id) {
        await supabase
          .from('budget_movements')
          .delete()
          .eq('id', targetLog.movement_id);
      }

      setPaymentLogs((prev) =>
        prev.filter((l) => !(l.payment_id === payment.id && l.period === period))
      );

      if (targetLog?.movement_id && onBudgetChange) {
        await onBudgetChange();
      }

      return { error: null };
    },
    [paymentLogs, onBudgetChange]
  );

  return {
    scheduledPayments,
    paymentLogs,
    loading,
    error,
    refreshPayments,
    createPayment,
    updatePayment,
    deletePayment,
    markPaymentAsPaid,
    unmarkPaymentAsPaid,
  };
}
