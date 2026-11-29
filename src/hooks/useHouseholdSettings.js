import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export const DEFAULT_HOUSEHOLD_SETTINGS = {
  id: 1,
  split_mode: 'equal',
  dylan_income: 0,
  anny_income: 0,
  dylan_percentage: 50,
  anny_percentage: 50,
};

/**
 * Divide un monto conjunto según el porcentaje de Dylan asegurando suma exacta
 * al peso sin pérdidas por redondeo.
 */
export function calculateSplitShare(amount, dylanPercentage = 50) {
  const cleanAmount = Math.round(Number(amount) || 0);
  const rawPct = Number(dylanPercentage);
  const pct = Number.isFinite(rawPct)
    ? Math.min(100, Math.max(0, rawPct))
    : 50;

  const dylanShare = Math.round((cleanAmount * pct) / 100);
  const annyShare = cleanAmount - dylanShare;

  return {
    dylanShare,
    annyShare,
  };
}

function normalizeSettingsRow(row) {
  if (!row) return DEFAULT_HOUSEHOLD_SETTINGS;
  const dylanPct = Math.min(
    100,
    Math.max(0, Math.round(Number(row.dylan_percentage ?? 50)))
  );
  const annyPct = Math.max(0, 100 - dylanPct);

  return {
    id: 1,
    split_mode: ['equal', 'proportional', 'custom'].includes(row.split_mode)
      ? row.split_mode
      : 'equal',
    dylan_income: Number(row.dylan_income) || 0,
    anny_income: Number(row.anny_income) || 0,
    dylan_percentage: dylanPct,
    anny_percentage: annyPct,
    updated_at: row.updated_at || null,
  };
}

export function useHouseholdSettings() {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [settings, setSettings] = useState(DEFAULT_HOUSEHOLD_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const hasLoadedOnceRef = useRef(false);

  const refreshSettings = useCallback(
    async ({ silent = false } = {}) => {
      if (!userId || !isSupabaseConfigured) {
        setSettings(DEFAULT_HOUSEHOLD_SETTINGS);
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
          .from('household_settings')
          .select(
            'id, split_mode, dylan_income, anny_income, dylan_percentage, anny_percentage, updated_at'
          )
          .eq('id', 1)
          .maybeSingle();

        if (queryError) {
          throw queryError;
        }

        hasLoadedOnceRef.current = true;
        setSettings(normalizeSettingsRow(data));
      } catch (err) {
        // Si aún no han corrido la migración SQL, mantiene 50/50 sin romper la interfaz
        console.warn('[HouseholdSettings] Usando reparto 50/50 por defecto:', err.message);
        setSettings(DEFAULT_HOUSEHOLD_SETTINGS);
      } finally {
        if (showLoader) {
          setLoading(false);
        }
      }
    },
    [userId]
  );

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  const updateSettings = useCallback(async (newSettings) => {
    const mode = ['equal', 'proportional', 'custom'].includes(
      newSettings.split_mode
    )
      ? newSettings.split_mode
      : 'equal';

    const dylanIncome = Math.max(0, Math.round(Number(newSettings.dylan_income) || 0));
    const annyIncome = Math.max(0, Math.round(Number(newSettings.anny_income) || 0));

    let dylanPct = 50;
    if (mode === 'equal') {
      dylanPct = 50;
    } else if (mode === 'proportional') {
      const combinedIncome = dylanIncome + annyIncome;
      if (combinedIncome <= 0) {
        return {
          data: null,
          error: new Error(
            'Ingresa el ingreso mensual de al menos uno de los dos para calcular la proporción.'
          ),
        };
      }
      dylanPct = Math.round((dylanIncome / combinedIncome) * 100);
    } else {
      dylanPct = Math.min(
        100,
        Math.max(0, Math.round(Number(newSettings.dylan_percentage ?? 50)))
      );
    }

    const annyPct = 100 - dylanPct;

    const payload = {
      id: 1,
      split_mode: mode,
      dylan_income: dylanIncome,
      anny_income: annyIncome,
      dylan_percentage: dylanPct,
      anny_percentage: annyPct,
      updated_at: new Date().toISOString(),
    };

    const { data, error: upsertError } = await supabase
      .from('household_settings')
      .upsert(payload, { onConflict: 'id' })
      .select(
        'id, split_mode, dylan_income, anny_income, dylan_percentage, anny_percentage, updated_at'
      )
      .single();

    if (upsertError) {
      return { data: null, error: upsertError };
    }

    const normalized = normalizeSettingsRow(data);
    setSettings(normalized);
    return { data: normalized, error: null };
  }, []);

  const splitSharedAmount = useCallback(
    (amount) => calculateSplitShare(amount, settings.dylan_percentage),
    [settings.dylan_percentage]
  );

  return {
    settings,
    loading,
    error,
    refreshSettings,
    updateSettings,
    splitSharedAmount,
  };
}
