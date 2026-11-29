import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export function usePockets() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [pockets, setPockets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const hasLoadedOnceRef = useRef(false);

  const refreshPockets = useCallback(
    async ({ silent = false } = {}) => {
      if (!userId || !isSupabaseConfigured) {
        setPockets([]);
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
          .from('savings_pockets')
          .select('id, name, emoji, target_amount, current_amount, created_by, created_at')
          .order('created_at', { ascending: true });

        if (queryError) throw queryError;

        hasLoadedOnceRef.current = true;
        setPockets(data || []);
      } catch (err) {
        setError(err.message || 'No se pudieron cargar los bolsillos de ahorro.');
      } finally {
        if (showLoader) {
          setLoading(false);
        }
      }
    },
    [userId]
  );

  useEffect(() => {
    refreshPockets();
  }, [refreshPockets]);

  const totalInPockets = useMemo(() => {
    return pockets.reduce(
      (sum, pocket) => sum + (Number(pocket.current_amount) || 0),
      0
    );
  }, [pockets]);

  const createPocket = useCallback(
    async ({ name, emoji = '🏦', target_amount = null }) => {
      if (!user) {
        return { data: null, error: new Error('Sesión no iniciada.') };
      }

      const trimmedName = name?.trim();
      if (!trimmedName) {
        return {
          data: null,
          error: new Error('Ingresa el nombre del bolsillo.'),
        };
      }

      let parsedTarget = null;
      if (target_amount !== '' && target_amount !== null && target_amount !== undefined) {
        const num = Math.round(Number(target_amount));
        if (!Number.isFinite(num) || num <= 0) {
          return {
            data: null,
            error: new Error('La meta opcional debe ser mayor a cero.'),
          };
        }
        parsedTarget = num;
      }

      const { data, error: insertError } = await supabase
        .from('savings_pockets')
        .insert({
          name: trimmedName,
          emoji: emoji?.trim() || '🏦',
          target_amount: parsedTarget,
          current_amount: 0,
          created_by: user.id,
        })
        .select('id, name, emoji, target_amount, current_amount, created_by, created_at')
        .single();

      if (insertError) {
        return { data: null, error: insertError };
      }

      setPockets((prev) => [...prev, data]);
      return { data, error: null };
    },
    [user]
  );

  const updatePocket = useCallback(
    async (pocketId, { name, emoji = '🏦', target_amount = null }) => {
      const trimmedName = name?.trim();
      if (!trimmedName) {
        return {
          data: null,
          error: new Error('Ingresa el nombre del bolsillo.'),
        };
      }

      let parsedTarget = null;
      if (target_amount !== '' && target_amount !== null && target_amount !== undefined) {
        const num = Math.round(Number(target_amount));
        if (!Number.isFinite(num) || num <= 0) {
          return {
            data: null,
            error: new Error('La meta opcional debe ser mayor a cero.'),
          };
        }
        parsedTarget = num;
      }

      const { data, error: updateError } = await supabase
        .from('savings_pockets')
        .update({
          name: trimmedName,
          emoji: emoji?.trim() || '🏦',
          target_amount: parsedTarget,
        })
        .eq('id', pocketId)
        .select('id, name, emoji, target_amount, current_amount, created_by, created_at')
        .single();

      if (updateError) {
        return { data: null, error: updateError };
      }

      setPockets((prev) =>
        prev.map((item) => (item.id === pocketId ? data : item))
      );
      return { data, error: null };
    },
    []
  );

  const deletePocket = useCallback(async (pocketId) => {
    const { error: deleteError } = await supabase
      .from('savings_pockets')
      .delete()
      .eq('id', pocketId);

    if (deleteError) {
      return { error: deleteError };
    }

    setPockets((prev) => prev.filter((item) => item.id !== pocketId));
    return { error: null };
  }, []);

  const adjustPocketBalance = useCallback(
    async (pocket, delta, maxReservable = Infinity) => {
      const numericDelta = Math.round(Number(delta));
      if (!Number.isFinite(numericDelta) || numericDelta === 0) {
        return {
          data: null,
          error: new Error('Ingresa un monto mayor a cero.'),
        };
      }

      const current = Number(pocket.current_amount) || 0;

      if (numericDelta > 0 && numericDelta > Math.max(0, Math.round(maxReservable))) {
        return {
          data: null,
          error: new Error(
            'El monto a reservar supera el saldo libre disponible.'
          ),
        };
      }

      const nextAmount = current + numericDelta;
      if (nextAmount < 0) {
        return {
          data: null,
          error: new Error(
            'No puedes liberar más dinero del reservado en este bolsillo.'
          ),
        };
      }

      const { data, error: updateError } = await supabase
        .from('savings_pockets')
        .update({ current_amount: nextAmount })
        .eq('id', pocket.id)
        .select('id, name, emoji, target_amount, current_amount, created_by, created_at')
        .single();

      if (updateError) {
        return { data: null, error: updateError };
      }

      setPockets((prev) =>
        prev.map((item) => (item.id === pocket.id ? data : item))
      );
      return { data, error: null };
    },
    []
  );

  return {
    pockets,
    totalInPockets,
    loading,
    error,
    refreshPockets,
    createPocket,
    updatePocket,
    deletePocket,
    adjustPocketBalance,
  };
}
