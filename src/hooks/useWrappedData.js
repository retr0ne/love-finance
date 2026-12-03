import { useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { formatShortPeriodMonth } from '../utils/formatters';
import {
  getCurrentPeriod,
  PAYMENT_CATEGORY_EMOJI,
  shiftPeriodString,
} from './usePayments';

const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const DEFAULT_HOME_CATEGORIES = [
  { id: 1, name: 'Electrodomésticos', emoji: '🔌', sort_order: 1 },
  { id: 2, name: 'Cocina', emoji: '🍳', sort_order: 2 },
  { id: 3, name: 'Decoración', emoji: '🪴', sort_order: 3 },
  { id: 4, name: 'Dormitorio', emoji: '🛏️', sort_order: 4 },
  { id: 5, name: 'Baño', emoji: '🚿', sort_order: 5 },
  { id: 6, name: 'Aseo', emoji: '🧹', sort_order: 6 },
  { id: 7, name: 'Muebles', emoji: '🛋️', sort_order: 7 },
  { id: 8, name: 'Herramientas', emoji: '🛠️', sort_order: 8 },
];

function getLocalPeriodFromTimestamp(dateInput) {
  if (!dateInput) return '';
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatWrappedPeriodLabel(mode, periodValue) {
  if (mode === 'yearly') {
    const yearStr = String(periodValue || new Date().getFullYear()).slice(0, 4);
    return `Año ${yearStr}`;
  }

  const normalized = periodValue || getCurrentPeriod();
  const [y, m] = normalized.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return normalized;
  return `${MONTH_NAMES_ES[m - 1]} ${y}`;
}

function buildHomePersonality({
  mode,
  totalIncome,
  totalSpent,
  dylanIncome,
  annyIncome,
  dylanPercent,
  totalItemsPurchased,
  topSpendingCategory,
}) {
  if (totalIncome === 0 && totalSpent === 0 && totalItemsPurchased === 0) {
    return {
      label: 'Lienzo en Blanco',
      emoji: '✨',
      tagline: 'Listos para escribir los próximos recuerdos y metas del hogar.',
    };
  }

  if (
    totalIncome > 0 &&
    dylanIncome > 0 &&
    annyIncome > 0 &&
    Math.abs(dylanPercent - 50) <= 8
  ) {
    return {
      label: 'Dúo en Equilibrio',
      emoji: '⚖️',
      tagline: 'Sincronía total construyendo su hogar hombro a hombro.',
    };
  }

  if (totalIncome > 0 && totalSpent > 0 && totalSpent <= totalIncome * 0.65) {
    return {
      label: 'Guardianes del Nido',
      emoji: '🛡️',
      tagline: 'Ahorro inteligente, cuentas claras y tranquilidad en casa.',
    };
  }

  const itemGoalThreshold = mode === 'yearly' ? 5 : 2;
  if (totalItemsPurchased >= itemGoalThreshold) {
    return {
      label: 'Cazadores de Metas',
      emoji: '🎯',
      tagline: 'Tachando deseos de la lista y equipando cada rincón juntos.',
    };
  }

  if (
    [
      'Muebles',
      'Decoración',
      'Dormitorio',
      'Electrodomésticos',
      'Cocina',
      'Baño',
    ].includes(topSpendingCategory?.name)
  ) {
    return {
      label: 'Arquitectos del Confort',
      emoji: '🛋️',
      tagline: 'Transformando cada espacio en su lugar favorito del mundo.',
    };
  }

  if (totalIncome >= totalSpent && totalSpent > 0) {
    return {
      label: 'Equipo Imparable',
      emoji: '🚀',
      tagline: 'Cumpliendo cada compromiso sin perder el pulso financiero.',
    };
  }

  return {
    label: 'Temporada de Inversión',
    emoji: '🏡',
    tagline: 'Apostando con todo por el bienestar y la comodidad de los dos.',
  };
}

/**
 * Calcula las métricas narrativas de "Hogar Wrapped" en modo Mensual ('YYYY-MM')
 * o Anual ('YYYY').
 */
export function useWrappedData({
  mode = 'monthly',
  selectedPeriod,
  items = [],
  categories = [],
  movements = [],
  paymentLogs = [],
  scheduledPayments = [],
}) {
  const normalizedMode = mode === 'yearly' ? 'yearly' : 'monthly';
  const currentPeriod = getCurrentPeriod();

  const targetPeriod = useMemo(() => {
    if (normalizedMode === 'yearly') {
      const rawYear = String(selectedPeriod || currentPeriod).slice(0, 4);
      return /^\d{4}$/.test(rawYear)
        ? rawYear
        : String(new Date().getFullYear());
    }
    const rawMonth = String(selectedPeriod || currentPeriod);
    return /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : currentPeriod;
  }, [normalizedMode, selectedPeriod, currentPeriod]);

  const [extraLogs, setExtraLogs] = useState([]);

  // Asegura contar con los payment_logs del período completo + 1 mes previo para comparativas de variación
  useEffect(() => {
    let cancelled = false;

    if (!isSupabaseConfigured) {
      setExtraLogs([]);
      return;
    }

    const rangeStart =
      normalizedMode === 'yearly'
        ? `${Number(targetPeriod) - 1}-12`
        : shiftPeriodString(targetPeriod, -1);
    const rangeEnd =
      normalizedMode === 'yearly' ? `${targetPeriod}-12` : targetPeriod;

    supabase
      .from('payment_logs')
      .select('*')
      .gte('period', rangeStart)
      .lte('period', rangeEnd)
      .then(({ data }) => {
        if (!cancelled) {
          setExtraLogs(data || []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setExtraLogs([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [normalizedMode, targetPeriod]);

  return useMemo(() => {
    const periodLabel = formatWrappedPeriodLabel(normalizedMode, targetPeriod);
    const matchesPeriod = (p) =>
      normalizedMode === 'yearly'
        ? Boolean(p && p.startsWith(`${targetPeriod}-`))
        : p === targetPeriod;

    const effectiveCategories =
      categories && categories.length > 0 ? categories : DEFAULT_HOME_CATEGORIES;

    const categoryById = new Map();
    for (const cat of effectiveCategories) {
      categoryById.set(Number(cat.id), cat);
    }

    const scheduledMap = new Map();
    for (const sp of scheduledPayments || []) {
      scheduledMap.set(sp.id, sp);
    }

    const itemsMap = new Map();
    for (const item of items || []) {
      itemsMap.set(item.id, item);
    }

    // Deduplica logs combinando memoria + consulta histórica
    const mergedLogsMap = new Map();
    for (const log of [...extraLogs, ...(paymentLogs || [])]) {
      if (log?.id) {
        mergedLogsMap.set(log.id, log);
      }
    }
    const allMergedLogs = Array.from(mergedLogsMap.values());

    // Mapa por categoría para detectar en qué se invirtió más dinero
    const spendingByCategory = new Map();
    const addCategorySpend = (name, emoji, amount, kind) => {
      const numeric = Number(amount) || 0;
      if (numeric <= 0) return;
      const key = name || 'Otros';
      const existing = spendingByCategory.get(key);
      if (existing) {
        existing.amount += numeric;
        existing.count += 1;
      } else {
        spendingByCategory.set(key, {
          name: key,
          emoji: emoji || '✨',
          amount: numeric,
          count: 1,
          kind,
        });
      }
    };

    // 1. Pagos fijos / servicios / mercado del período
    const linkedPaymentMovementIds = new Set();
    let paymentsSpent = 0;
    let paymentsCount = 0;

    for (const log of allMergedLogs) {
      if (!matchesPeriod(log.period)) continue;
      if (log.movement_id) {
        linkedPaymentMovementIds.add(log.movement_id);
      }
      const parent = scheduledMap.get(log.payment_id);
      const catName = parent?.category || 'Otros';
      const catEmoji = PAYMENT_CATEGORY_EMOJI[catName] || '📌';
      const amount = Number(log.actual_amount) || 0;

      paymentsSpent += amount;
      paymentsCount += 1;
      addCategorySpend(catName, catEmoji, amount, 'payment');
    }

    // 2. Movimientos de presupuesto del período (ingresos + compras no vinculadas a payment_logs)
    let totalIncome = 0;
    let dylanIncome = 0;
    let annyIncome = 0;
    let purchasesSpent = 0;
    const movementCoveredItemIds = new Set();

    // Registra la primera compra por item_id en todo el historial para saber cuándo se compró realmente cada objeto
    const earliestPurchasePeriodByItem = new Map();
    for (const mv of movements || []) {
      if (mv.type !== 'compra' || !mv.item_id) continue;
      const mvPeriod = getLocalPeriodFromTimestamp(mv.created_at);
      if (!mvPeriod) continue;
      const prevEarliest = earliestPurchasePeriodByItem.get(mv.item_id);
      if (!prevEarliest || mvPeriod < prevEarliest) {
        earliestPurchasePeriodByItem.set(mv.item_id, mvPeriod);
      }
    }

    for (const mv of movements || []) {
      const mvPeriod = getLocalPeriodFromTimestamp(mv.created_at);
      if (!matchesPeriod(mvPeriod)) continue;

      const amount = Number(mv.amount) || 0;
      const authorName = mv.profiles?.name?.trim().toLowerCase() || '';

      if (mv.type === 'ingreso') {
        totalIncome += amount;
        if (authorName === 'dylan') dylanIncome += amount;
        else if (authorName === 'anny') annyIncome += amount;
      } else if (mv.type === 'compra') {
        if (linkedPaymentMovementIds.has(mv.id)) continue;

        if (mv.item_id) {
          movementCoveredItemIds.add(mv.item_id);
        }

        purchasesSpent += amount;
        const linkedItem = mv.item_id ? itemsMap.get(mv.item_id) : null;
        const itemCat = linkedItem
          ? categoryById.get(Number(linkedItem.category_id)) ||
            linkedItem.categories
          : null;

        addCategorySpend(
          itemCat?.name || 'Compras del hogar',
          itemCat?.emoji || '🛍️',
          amount,
          'item'
        );
      }
    }

    // 3. Objetos comprados en el período fuera de caja (sin movimiento en budget_movements) + conteo de objetos comprados
    let totalItemsPurchased = 0;

    for (const item of items || []) {
      if (!item.is_purchased) continue;

      const effectivePurchasePeriod =
        earliestPurchasePeriodByItem.get(item.id) ||
        getLocalPeriodFromTimestamp(item.created_at);

      if (matchesPeriod(effectivePurchasePeriod)) {
        totalItemsPurchased += 1;
      }

      if (
        !movementCoveredItemIds.has(item.id) &&
        !earliestPurchasePeriodByItem.has(item.id) &&
        matchesPeriod(getLocalPeriodFromTimestamp(item.created_at))
      ) {
        const val =
          item.payment_method === 'credito' && Number(item.installments) > 0
            ? Math.round(
                (Number(item.actual_price ?? item.budget) || 0) /
                  Number(item.installments)
              )
            : Number(item.actual_price ?? item.budget) || 0;

        purchasesSpent += val;
        const itemCat =
          categoryById.get(Number(item.category_id)) || item.categories;
        addCategorySpend(
          itemCat?.name || 'Compras del hogar',
          itemCat?.emoji || '🛍️',
          val,
          'item'
        );
      }
    }

    const totalSpent = paymentsSpent + purchasesSpent;
    const netBalance = totalIncome - totalSpent;

    // 4. MVP de los Aportes (topContributor)
    const dylanPercent =
      totalIncome > 0 ? Math.round((dylanIncome / totalIncome) * 100) : 0;
    const annyPercent =
      totalIncome > 0
        ? dylanIncome + annyIncome === totalIncome
          ? Math.max(0, 100 - dylanPercent)
          : Math.round((annyIncome / totalIncome) * 100)
        : 0;

    let topContributor;
    if (totalIncome <= 0 || (dylanIncome === 0 && annyIncome === 0)) {
      topContributor = {
        name: 'Sin aportes',
        amount: 0,
        percent: 0,
        difference: 0,
        dylanAmount: 0,
        annyAmount: 0,
        dylanPercent: 0,
        annyPercent: 0,
        hasData: false,
      };
    } else if (dylanIncome > annyIncome) {
      topContributor = {
        name: 'Dylan',
        amount: dylanIncome,
        percent: dylanPercent,
        difference: dylanIncome - annyIncome,
        dylanAmount: dylanIncome,
        annyAmount: annyIncome,
        dylanPercent,
        annyPercent,
        hasData: true,
      };
    } else if (annyIncome > dylanIncome) {
      topContributor = {
        name: 'Anny',
        amount: annyIncome,
        percent: annyPercent,
        difference: annyIncome - dylanIncome,
        dylanAmount: dylanIncome,
        annyAmount: annyIncome,
        dylanPercent,
        annyPercent,
        hasData: true,
      };
    } else {
      topContributor = {
        name: 'Empate',
        amount: dylanIncome,
        percent: 50,
        difference: 0,
        dylanAmount: dylanIncome,
        annyAmount: annyIncome,
        dylanPercent: 50,
        annyPercent: 50,
        hasData: true,
      };
    }

    // 5. Categoría en la que más se invirtió (topSpendingCategory)
    const sortedSpendingCategories = Array.from(
      spendingByCategory.values()
    ).sort((a, b) => b.amount - a.amount);

    const topCatRaw = sortedSpendingCategories[0] || null;
    const topSpendingCategory = topCatRaw
      ? {
          name: topCatRaw.name,
          emoji: topCatRaw.emoji,
          amount: topCatRaw.amount,
          count: topCatRaw.count,
          kind: topCatRaw.kind,
          percentOfSpent:
            totalSpent > 0
              ? Math.round((topCatRaw.amount / totalSpent) * 100)
              : 0,
          hasData: true,
        }
      : {
          name: 'Sin gastos registrados',
          emoji: '✨',
          amount: 0,
          count: 0,
          kind: null,
          percentOfSpent: 0,
          hasData: false,
        };

    // 6. Factura/servicio con mayor incremento porcentual frente al mes inmediatamente anterior
    const logsByPaymentAndPeriod = new Map();
    for (const log of allMergedLogs) {
      if (log.payment_id && log.period) {
        logsByPaymentAndPeriod.set(`${log.payment_id}:${log.period}`, log);
      }
    }

    let bestSpike = null;
    let comparableBillsCount = 0;

    for (const log of allMergedLogs) {
      if (!matchesPeriod(log.period)) continue;
      const prevPeriod = shiftPeriodString(log.period, -1);
      const prevLog = logsByPaymentAndPeriod.get(
        `${log.payment_id}:${prevPeriod}`
      );
      if (!prevLog) continue;

      const prevAmount = Number(prevLog.actual_amount) || 0;
      const newAmount = Number(log.actual_amount) || 0;
      if (prevAmount <= 0) continue;

      comparableBillsCount += 1;

      if (newAmount > prevAmount) {
        const rawPct = ((newAmount - prevAmount) / prevAmount) * 100;
        const increasePercent = Math.max(1, Math.round(rawPct));
        const diffAmount = newAmount - prevAmount;
        const parent = scheduledMap.get(log.payment_id);
        const catName = parent?.category || 'Otros';
        const emoji = PAYMENT_CATEGORY_EMOJI[catName] || '📈';

        const isBetter =
          !bestSpike ||
          increasePercent > bestSpike.increasePercent ||
          (increasePercent === bestSpike.increasePercent &&
            diffAmount > bestSpike.diffAmount);

        if (isBetter) {
          const prevMonthShort = formatShortPeriodMonth(prevPeriod);
          const currMonthShort = formatShortPeriodMonth(log.period);
          bestSpike = {
            hasIncrease: true,
            title: parent?.title || catName,
            category: catName,
            emoji,
            previousAmount: prevAmount,
            newAmount,
            diffAmount,
            increasePercent,
            period: log.period,
            previousPeriod: prevPeriod,
            transitionLabel: `${prevMonthShort} → ${currMonthShort}`,
            message: `Subió ${increasePercent}% comparado con ${prevMonthShort}.`,
          };
        }
      }
    }

    const highestBillIncrease = bestSpike || {
      hasIncrease: false,
      title: '¡Cero sustos en facturas!',
      category: 'Ahorro',
      emoji: '🌿',
      previousAmount: 0,
      newAmount: 0,
      diffAmount: 0,
      increasePercent: 0,
      period: targetPeriod,
      previousPeriod: null,
      transitionLabel: null,
      message:
        comparableBillsCount > 0
          ? 'Ningún servicio ni pago mensual subió frente al mes anterior. ¡Facturas bajo control!'
          : 'No se registraron alzas en facturas de servicios durante este período. ¡Todo en calma en casa!',
    };

    // 7. Avance de las 8 categorías del hogar (mayor y menor avance)
    const itemsByCategory = new Map();
    for (const item of items || []) {
      const catId = Number(item.category_id);
      if (!itemsByCategory.has(catId)) {
        itemsByCategory.set(catId, []);
      }
      itemsByCategory.get(catId).push(item);
    }

    const homeCategoryProgress = effectiveCategories.map((cat) => {
      const catItems = itemsByCategory.get(Number(cat.id)) || [];
      const totalCount = catItems.length;
      const purchasedCount = catItems.filter((i) => i.is_purchased).length;
      const pendingCount = totalCount - purchasedCount;
      const progressPercent =
        totalCount > 0 ? Math.round((purchasedCount / totalCount) * 100) : 0;

      return {
        id: cat.id,
        name: cat.name,
        emoji: cat.emoji || '🏠',
        purchasedCount,
        totalCount,
        pendingCount,
        ratioLabel: `${purchasedCount}/${totalCount}`,
        progressPercent,
        hasData: totalCount > 0,
      };
    });

    const nonEmptyHomeCategories = homeCategoryProgress.filter(
      (c) => c.totalCount >= 1
    );

    const mostProgressedCategory =
      nonEmptyHomeCategories.length > 0
        ? [...nonEmptyHomeCategories].sort((a, b) => {
            if (b.progressPercent !== a.progressPercent) {
              return b.progressPercent - a.progressPercent;
            }
            if (b.purchasedCount !== a.purchasedCount) {
              return b.purchasedCount - a.purchasedCount;
            }
            return b.totalCount - a.totalCount;
          })[0]
        : {
            id: null,
            name: 'Sin objetos aún',
            emoji: '🏠',
            purchasedCount: 0,
            totalCount: 0,
            pendingCount: 0,
            ratioLabel: '0/0',
            progressPercent: 0,
            hasData: false,
          };

    const leastCandidates =
      nonEmptyHomeCategories.length > 1
        ? nonEmptyHomeCategories.filter(
            (c) => c.id !== mostProgressedCategory.id
          )
        : nonEmptyHomeCategories;

    const leastProgressedCategory =
      leastCandidates.length > 0
        ? [...leastCandidates].sort((a, b) => {
            if (a.progressPercent !== b.progressPercent) {
              return a.progressPercent - b.progressPercent;
            }
            return b.pendingCount - a.pendingCount;
          })[0]
        : {
            id: null,
            name: 'Lista al día',
            emoji: '🌱',
            purchasedCount: 0,
            totalCount: 0,
            pendingCount: 0,
            ratioLabel: '0/0',
            progressPercent: 0,
            hasData: false,
          };

    // 8. Personalidad financiera dinámica del hogar
    const personalityObj = buildHomePersonality({
      mode: normalizedMode,
      totalIncome,
      totalSpent,
      dylanIncome,
      annyIncome,
      dylanPercent,
      totalItemsPurchased,
      topSpendingCategory,
    });

    return {
      mode: normalizedMode,
      periodKey: targetPeriod,
      periodLabel,
      totalSpent,
      paymentsSpent,
      purchasesSpent,
      paymentsCount,
      totalIncome,
      netBalance,
      topContributor,
      topSpendingCategory,
      highestBillIncrease,
      mostProgressedCategory,
      leastProgressedCategory,
      totalItemsPurchased,
      homePersonality: personalityObj.label,
      homePersonalityEmoji: personalityObj.emoji,
      homePersonalityTagline: personalityObj.tagline,
    };
  }, [
    normalizedMode,
    targetPeriod,
    items,
    categories,
    movements,
    paymentLogs,
    extraLogs,
    scheduledPayments,
  ]);
}
