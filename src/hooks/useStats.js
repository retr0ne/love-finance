import { useMemo } from 'react';

/**
 * Calcula las estadísticas de aportes (Dylan vs Anny), ejecución presupuestaria,
 * compras a crédito con seguimiento de cuotas pagadas y progreso por categoría.
 */
export function calculateStats(movements = [], items = [], categories = []) {
  let dylanTotal = 0;
  let annyTotal = 0;
  let totalIncome = 0;
  let totalSpent = 0;

  for (const movement of movements || []) {
    const amount = Number(movement.amount) || 0;

    if (movement.type === 'ingreso') {
      totalIncome += amount;
      const authorName = movement.profiles?.name?.trim().toLowerCase() || '';
      if (authorName === 'dylan') {
        dylanTotal += amount;
      } else if (authorName === 'anny') {
        annyTotal += amount;
      }
    } else if (movement.type === 'compra') {
      totalSpent += amount;
    }
  }

  let dylanPercent = 0;
  let annyPercent = 0;

  if (totalIncome > 0) {
    dylanPercent = Math.round((dylanTotal / totalIncome) * 100);
    if (dylanTotal + annyTotal === totalIncome) {
      annyPercent = Math.max(0, 100 - dylanPercent);
    } else {
      annyPercent = Math.round((annyTotal / totalIncome) * 100);
    }
  }

  const executionPercent =
    totalIncome > 0 ? Math.round((totalSpent / totalIncome) * 100) : 0;

  const totalItems = (items || []).length;
  const purchasedItems = (items || []).filter((item) => item.is_purchased).length;
  const globalProgressPercent =
    totalItems > 0 ? Math.round((purchasedItems / totalItems) * 100) : 0;

  const itemsByCategory = new Map();
  for (const item of items || []) {
    const key = Number(item.category_id);
    if (!itemsByCategory.has(key)) {
      itemsByCategory.set(key, []);
    }
    itemsByCategory.get(key).push(item);
  }

  const categoryStats = (categories || [])
    .map((category) => {
      const catItems = itemsByCategory.get(Number(category.id)) || [];
      const totalCount = catItems.length;
      let purchasedCount = 0;
      let pendingBudget = 0;
      let spentAmount = 0;

      for (const item of catItems) {
        if (item.is_purchased) {
          purchasedCount += 1;
          spentAmount += Number(item.actual_price ?? item.budget) || 0;
        } else {
          pendingBudget += Number(item.budget) || 0;
        }
      }

      const progressPercent =
        totalCount > 0 ? Math.round((purchasedCount / totalCount) * 100) : 0;

      return {
        id: category.id,
        name: category.name,
        emoji: category.emoji,
        sortOrder: category.sort_order ?? 99,
        totalCount,
        purchasedCount,
        progressPercent,
        pendingBudget,
        spentAmount,
      };
    })
    .sort((a, b) => {
      const aHasItems = a.totalCount > 0 ? 1 : 0;
      const bHasItems = b.totalCount > 0 ? 1 : 0;
      if (bHasItems !== aHasItems) {
        return bHasItems - aHasItems;
      }
      return a.sortOrder - b.sortOrder;
    });

  // Compras a crédito y cuotas mensuales (solo activas suman a la carga mensual)
  const creditItems = (items || [])
    .filter(
      (item) =>
        item.is_purchased === true &&
        item.payment_method === 'credito' &&
        Number(item.installments) > 0
    )
    .map((item) => {
      const totalValue = Number(item.actual_price || item.budget) || 0;
      const installmentsCount = Number(item.installments);
      const paidInstallments = Math.min(
        installmentsCount,
        Math.max(0, Number(item.paid_installments) || 0)
      );
      const remainingInstallments = Math.max(
        0,
        installmentsCount - paidInstallments
      );
      const monthlyPayment = Math.round(totalValue / installmentsCount);
      const remainingDebt = remainingInstallments * monthlyPayment;
      const isCompleted = paidInstallments >= installmentsCount;

      return {
        ...item,
        paidInstallments,
        remainingInstallments,
        monthlyPayment,
        remainingDebt,
        isCompleted,
      };
    })
    .sort((a, b) => {
      if (a.isCompleted !== b.isCompleted) {
        return a.isCompleted ? 1 : -1;
      }
      return b.monthlyPayment - a.monthlyPayment;
    });

  const monthlyByPayer = {
    Dylan: 0,
    Anny: 0,
    Conjunto: 0,
  };

  let activeCount = 0;
  let totalMonthly = 0;
  let totalCreditValue = 0;
  let totalRemainingDebt = 0;

  for (const item of creditItems) {
    totalCreditValue += Number(item.actual_price || item.budget) || 0;

    if (!item.isCompleted) {
      activeCount += 1;
      totalMonthly += item.monthlyPayment;
      totalRemainingDebt += item.remainingDebt;

      if (item.payer === 'Dylan') {
        monthlyByPayer.Dylan += item.monthlyPayment;
      } else if (item.payer === 'Anny') {
        monthlyByPayer.Anny += item.monthlyPayment;
      } else if (item.payer === 'Conjunto') {
        monthlyByPayer.Conjunto += item.monthlyPayment;
      }
    }
  }

  return {
    contributions: {
      dylanTotal,
      dylanPercent,
      annyTotal,
      annyPercent,
      totalIncome,
      totalSpent,
      executionPercent,
    },
    globalProgress: {
      purchasedItems,
      totalItems,
      progressPercent: globalProgressPercent,
    },
    categoryStats,
    creditStats: {
      creditItems,
      totalCount: creditItems.length,
      activeCount,
      totalMonthly,
      totalCreditValue,
      totalRemainingDebt,
      monthlyByPayer,
    },
  };
}

export function useStats(movements, items, categories) {
  return useMemo(
    () => calculateStats(movements, items, categories),
    [movements, items, categories]
  );
}
