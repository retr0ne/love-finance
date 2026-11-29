import { useMemo } from 'react';

export const CRITICALITY_WEIGHTS = {
  Urgente: 4,
  Necesario: 3,
  Deseable: 2,
  Lujo: 1,
};

function compareByPriorityAndCost(a, b) {
  const weightA = CRITICALITY_WEIGHTS[a.criticality] || 0;
  const weightB = CRITICALITY_WEIGHTS[b.criticality] || 0;

  if (weightB !== weightA) {
    return weightB - weightA;
  }

  const budgetA = Number(a.budget) || 0;
  const budgetB = Number(b.budget) || 0;

  if (budgetA !== budgetB) {
    return budgetA - budgetB;
  }

  return new Date(a.created_at || 0) - new Date(b.created_at || 0);
}

/**
 * Calcula el combo recomendado mediante algoritmo greedy priorizando criticidad
 * y menor presupuesto en caso de empate.
 */
export function calculateRecommendations(items = [], availableBalance = 0) {
  const balance = Number(availableBalance) || 0;
  const pendingItems = (items || []).filter((item) => !item.is_purchased);
  const sortedPending = [...pendingItems].sort(compareByPriorityAndCost);

  const allAffordable =
    balance > 0
      ? sortedPending.filter((item) => {
          const itemBudget = Number(item.budget) || 0;
          return itemBudget <= balance;
        })
      : [];

  const recommendedCombo = [];
  let comboTotal = 0;

  for (const item of allAffordable) {
    const itemBudget = Number(item.budget) || 0;
    if (comboTotal + itemBudget <= balance) {
      recommendedCombo.push(item);
      comboTotal += itemBudget;
    }
  }

  const remainingAfterCombo =
    recommendedCombo.length > 0 ? Math.max(0, balance - comboTotal) : Math.max(0, balance);

  const nextTargetItem =
    allAffordable.length === 0 && sortedPending.length > 0
      ? sortedPending[0]
      : null;

  const amountNeededForTarget = nextTargetItem
    ? Math.max(0, (Number(nextTargetItem.budget) || 0) - balance)
    : 0;

  return {
    recommendedCombo,
    comboTotal,
    remainingAfterCombo,
    allAffordable,
    nextTargetItem,
    amountNeededForTarget,
  };
}

export function useRecommendations(items, availableBalance) {
  return useMemo(
    () => calculateRecommendations(items, availableBalance),
    [items, availableBalance]
  );
}
