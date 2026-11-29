import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const MIN_BACKGROUND_IDLE_MS = 45_000;

/**
 * Suscribe un único canal multiplexado de Supabase Realtime dependiente solo de userId
 * (para no reconectar en TOKEN_REFRESHED) y actualiza datos en segundo plano sin skeletons.
 */
export function useRealtimeSync({
  refreshBudget,
  refreshItems,
  refreshPayments,
  refreshPockets,
  refreshSettings,
  refreshSettlements,
}) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [isLive, setIsLive] = useState(false);

  const handlersRef = useRef({
    refreshBudget,
    refreshItems,
    refreshPayments,
    refreshPockets,
    refreshSettings,
    refreshSettlements,
  });

  useEffect(() => {
    handlersRef.current = {
      refreshBudget,
      refreshItems,
      refreshPayments,
      refreshPockets,
      refreshSettings,
      refreshSettlements,
    };
  }, [
    refreshBudget,
    refreshItems,
    refreshPayments,
    refreshPockets,
    refreshSettings,
    refreshSettlements,
  ]);

  useEffect(() => {
    if (!userId || !isSupabaseConfigured) {
      setIsLive(false);
      return;
    }

    let hiddenSince = null;
    const timers = {
      budget: null,
      items: null,
      payments: null,
      pockets: null,
      settings: null,
      settlements: null,
    };

    function scheduleSilentRefresh(domain, fnKey) {
      if (timers[domain]) {
        clearTimeout(timers[domain]);
      }
      timers[domain] = setTimeout(() => {
        handlersRef.current[fnKey]?.({ silent: true });
      }, 250);
    }

    const channel = supabase
      .channel(`hogar-realtime-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'budget_movements' },
        () => scheduleSilentRefresh('budget', 'refreshBudget')
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'items' },
        () => scheduleSilentRefresh('items', 'refreshItems')
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'item_links' },
        () => scheduleSilentRefresh('items', 'refreshItems')
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'scheduled_payments' },
        () => scheduleSilentRefresh('payments', 'refreshPayments')
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'payment_logs' },
        () => scheduleSilentRefresh('payments', 'refreshPayments')
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'savings_pockets' },
        () => scheduleSilentRefresh('pockets', 'refreshPockets')
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'household_settings' },
        () => scheduleSilentRefresh('settings', 'refreshSettings')
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shared_expenses_ledger' },
        () => scheduleSilentRefresh('settlements', 'refreshSettlements')
      )
      .subscribe((status) => {
        setIsLive(status === 'SUBSCRIBED');
      });

    // Solo sincroniza en segundo plano si la pestaña estuvo inactiva > 45s (sin tocar loading ni UI)
    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        hiddenSince = Date.now();
        return;
      }

      if (
        document.visibilityState === 'visible' &&
        hiddenSince &&
        Date.now() - hiddenSince >= MIN_BACKGROUND_IDLE_MS
      ) {
        hiddenSince = null;
        handlersRef.current.refreshBudget?.({ silent: true });
        handlersRef.current.refreshItems?.({ silent: true });
        handlersRef.current.refreshPayments?.({ silent: true });
        handlersRef.current.refreshPockets?.({ silent: true });
        handlersRef.current.refreshSettings?.({ silent: true });
        handlersRef.current.refreshSettlements?.({ silent: true });
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      Object.values(timers).forEach((t) => {
        if (t) clearTimeout(t);
      });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      supabase.removeChannel(channel);
      setIsLive(false);
    };
  }, [userId]);

  return { isLive };
}
