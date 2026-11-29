import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { calculateSplitShare } from './useHouseholdSettings';

/**
 * Calcula el saldo neto entre Dylan y Anny:
 * - Positivo (> 0): Anny le debe a Dylan
 * - Negativo (< 0): Dylan le debe a Anny
 * - Cero (0): Están a mano
 */
export function calculateNetSettlement(entries = []) {
  let balance = 0;

  for (const entry of entries || []) {
    const amount = Number(entry.amount) || 0;
    const dylanShare = Number(entry.dylan_share) || 0;
    const annyShare = Number(entry.anny_share) || 0;

    if (entry.type === 'expense') {
      if (entry.paid_by_name === 'Dylan') {
        balance += annyShare;
      } else if (entry.paid_by_name === 'Anny') {
        balance -= dylanShare;
      }
    } else if (entry.type === 'settlement') {
      if (entry.paid_by_name === 'Anny') {
        balance -= amount;
      } else if (entry.paid_by_name === 'Dylan') {
        balance += amount;
      }
    }
  }

  const rounded = Math.round(balance);

  if (rounded > 0) {
    return {
      rawBalance: rounded,
      netBalance: rounded,
      debtor: 'Anny',
      creditor: 'Dylan',
    };
  }

  if (rounded < 0) {
    return {
      rawBalance: rounded,
      netBalance: Math.abs(rounded),
      debtor: 'Dylan',
      creditor: 'Anny',
    };
  }

  return {
    rawBalance: 0,
    netBalance: 0,
    debtor: null,
    creditor: null,
  };
}

export function useSettlements({ splitSharedAmount } = {}) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const hasLoadedOnceRef = useRef(false);

  const computeSplit = useCallback(
    (amount) => {
      if (splitSharedAmount) {
        return splitSharedAmount(amount);
      }
      return calculateSplitShare(amount, 50);
    },
    [splitSharedAmount]
  );

  const refreshSettlements = useCallback(
    async ({ silent = false } = {}) => {
      if (!userId || !isSupabaseConfigured) {
        setEntries([]);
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
        const { data, error: queryError } = await supabase
          .from('shared_expenses_ledger')
          .select(
            'id, type, paid_by_name, amount, dylan_share, anny_share, description, source_type, source_id, created_by, created_at'
          )
          .order('created_at', { ascending: false });

        if (queryError) throw queryError;

        hasLoadedOnceRef.current = true;
        setEntries(data || []);
      } catch (err) {
        // Si aún no han ejecutado la migración SQL, degradamos suavemente a lista vacía
        console.warn('[Settlements] Tabla pendiente o sin acceso:', err.message);
        setEntries([]);
      } finally {
        if (showLoader) {
          setLoading(false);
        }
      }
    },
    [userId]
  );

  useEffect(() => {
    refreshSettlements();
  }, [refreshSettlements]);

  const { netBalance, debtor, creditor } = useMemo(
    () => calculateNetSettlement(entries),
    [entries]
  );

  const addSharedExpense = useCallback(
    async ({
      paidByName,
      amount,
      description,
      sourceType = 'manual',
      sourceId = null,
    }) => {
      if (!userId) {
        return { data: null, error: new Error('Sesión no iniciada.') };
      }

      if (!['Dylan', 'Anny'].includes(paidByName)) {
        return {
          data: null,
          error: new Error('Selecciona quién pagó el gasto de su bolsillo.'),
        };
      }

      const numericAmount = Math.round(Number(amount));
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return {
          data: null,
          error: new Error('El monto del gasto debe ser mayor a cero.'),
        };
      }

      const cleanDesc = description?.trim();
      if (!cleanDesc) {
        return {
          data: null,
          error: new Error('Ingresa una descripción para el gasto.'),
        };
      }

      const { dylanShare, annyShare } = computeSplit(numericAmount);

      const { data, error: insertError } = await supabase
        .from('shared_expenses_ledger')
        .insert({
          type: 'expense',
          paid_by_name: paidByName,
          amount: numericAmount,
          dylan_share: dylanShare,
          anny_share: annyShare,
          description: cleanDesc,
          source_type: sourceType,
          source_id: sourceId,
          created_by: userId,
        })
        .select('*')
        .single();

      if (insertError) {
        return { data: null, error: insertError };
      }

      setEntries((prev) => [data, ...prev]);
      return { data, error: null };
    },
    [userId, computeSplit]
  );

  const settleDebt = useCallback(
    async ({ fromUser, amount, note = '' }) => {
      if (!userId) {
        return { data: null, error: new Error('Sesión no iniciada.') };
      }

      if (!['Dylan', 'Anny'].includes(fromUser)) {
        return {
          data: null,
          error: new Error('Usuario deudor no válido.'),
        };
      }

      const numericAmount = Math.round(Number(amount));
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return {
          data: null,
          error: new Error('Ingresa un monto mayor a cero para saldar.'),
        };
      }

      const recipient = fromUser === 'Dylan' ? 'Anny' : 'Dylan';
      const cleanNote =
        note?.trim() || `Pago de cuadre (${fromUser} → ${recipient})`;

      const { data, error: insertError } = await supabase
        .from('shared_expenses_ledger')
        .insert({
          type: 'settlement',
          paid_by_name: fromUser,
          amount: numericAmount,
          dylan_share: 0,
          anny_share: 0,
          description: cleanNote,
          source_type: 'manual',
          source_id: null,
          created_by: userId,
        })
        .select('*')
        .single();

      if (insertError) {
        return { data: null, error: insertError };
      }

      setEntries((prev) => [data, ...prev]);
      return { data, error: null };
    },
    [userId]
  );

  const deleteLedgerEntry = useCallback(async (entryId) => {
    const { error: deleteError } = await supabase
      .from('shared_expenses_ledger')
      .delete()
      .eq('id', entryId);

    if (deleteError) {
      return { error: deleteError };
    }

    setEntries((prev) => prev.filter((item) => item.id !== entryId));
    return { error: null };
  }, []);

  const deleteBySource = useCallback(async (sourceType, sourceId) => {
    if (!sourceType || !sourceId) return;

    const { error: deleteError } = await supabase
      .from('shared_expenses_ledger')
      .delete()
      .eq('source_type', sourceType)
      .eq('source_id', sourceId);

    if (!deleteError) {
      setEntries((prev) =>
        prev.filter(
          (item) =>
            !(item.source_type === sourceType && item.source_id === sourceId)
        )
      );
    }
  }, []);

  return {
    entries,
    netBalance,
    debtor,
    creditor,
    loading,
    error,
    refreshSettlements,
    addSharedExpense,
    settleDebt,
    deleteLedgerEntry,
    deleteBySource,
  };
}
