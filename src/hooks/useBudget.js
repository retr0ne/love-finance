import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export function useBudget() {
  const { user, profile } = useAuth();
  const userId = user?.id ?? null;
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const hasLoadedOnceRef = useRef(false);

  const refreshBudget = useCallback(
    async ({ silent = false } = {}) => {
      if (!userId || !isSupabaseConfigured) {
        setMovements([]);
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
          .from('budget_movements')
          .select('id, user_id, amount, type, note, item_id, created_at, profiles(id, name, avatar_emoji), items(id, name)')
          .order('created_at', { ascending: false });

        if (queryError) {
          throw queryError;
        }

        hasLoadedOnceRef.current = true;
        setMovements(data ?? []);
      } catch (err) {
        setError(err.message || 'No se pudo cargar el presupuesto.');
      } finally {
        if (showLoader) {
          setLoading(false);
        }
      }
    },
    [userId]
  );

  useEffect(() => {
    refreshBudget();
  }, [refreshBudget]);

  const { totalIncome, totalSpent, availableBalance } = useMemo(() => {
    let income = 0;
    let spent = 0;

    for (const movement of movements) {
      const amount = Number(movement.amount) || 0;
      if (movement.type === 'ingreso') {
        income += amount;
      } else if (movement.type === 'compra') {
        spent += amount;
      }
    }

    return {
      totalIncome: income,
      totalSpent: spent,
      availableBalance: income - spent,
    };
  }, [movements]);

  const addFunds = useCallback(
    async (amount, note = '') => {
      if (!user) {
        return {
          data: null,
          error: new Error('Debes iniciar sesión para aportar fondos.'),
        };
      }

      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return {
          data: null,
          error: new Error('Ingresa un monto válido mayor a cero.'),
        };
      }

      const cleanNote = note?.trim() || null;

      const { data, error: insertError } = await supabase
        .from('budget_movements')
        .insert({
          user_id: user.id,
          amount: Math.round(numericAmount),
          type: 'ingreso',
          note: cleanNote,
        })
        .select('id, user_id, amount, type, note, item_id, created_at, profiles(id, name, avatar_emoji), items(id, name)')
        .single();

      if (insertError) {
        return { data: null, error: insertError };
      }

      const enrichedMovement = {
        ...data,
        profiles:
          data.profiles ||
          (profile
            ? {
                id: profile.id,
                name: profile.name,
                avatar_emoji: profile.avatar_emoji,
              }
            : null),
      };

      setMovements((prev) => [enrichedMovement, ...prev]);
      return { data: enrichedMovement, error: null };
    },
    [user, profile]
  );

  return {
    movements,
    totalIncome,
    totalSpent,
    availableBalance,
    loading,
    error,
    addFunds,
    refreshBudget,
  };
}
