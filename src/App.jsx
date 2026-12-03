import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FilterX,
  Loader2,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import AddFundsModal from './components/AddFundsModal';
import BudgetHeader from './components/BudgetHeader';
import FilterBar from './components/FilterBar';
import InstallPwaBanner from './components/InstallPwaBanner';
import ItemCard from './components/ItemCard';
import ItemDetailModal from './components/ItemDetailModal';
import ItemFormModal from './components/ItemFormModal';
import Layout from './components/Layout';
import LoginScreen from './components/LoginScreen';
import MovementsHistory from './components/MovementsHistory';
import PayConfirmModal from './components/PayConfirmModal';
import PayInstallmentModal from './components/PayInstallmentModal';
import PaymentFormModal from './components/PaymentFormModal';
import PaymentsSection from './components/PaymentsSection';
import { PocketAdjustModal, PocketFormModal } from './components/PocketModals';
import PocketsSection from './components/PocketsSection';
import PurchaseConfirmModal from './components/PurchaseConfirmModal';
import RecommendationsCard from './components/RecommendationsCard';
import SplitSettingsModal from './components/SplitSettingsModal';
import StatsSection from './components/StatsSection';
import Toast from './components/Toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { useBudget } from './hooks/useBudget';
import { useHouseholdSettings } from './hooks/useHouseholdSettings';
import { useItems } from './hooks/useItems';
import { useMonthlyReport } from './hooks/useMonthlyReport';
import {
  buildPeriodPayments,
  getCurrentPeriod,
  usePayments,
} from './hooks/usePayments';
import { usePockets } from './hooks/usePockets';
import { useRealtimeSync } from './hooks/useRealtimeSync';
import { useRecommendations } from './hooks/useRecommendations';
import { useSettlements } from './hooks/useSettlements';
import { useStats } from './hooks/useStats';

const CRITICALITY_ORDER = {
  Urgente: 1,
  Necesario: 2,
  Deseable: 3,
  Lujo: 4,
};

function AuthenticatedView() {
  const {
    movements,
    availableBalance,
    loading: budgetLoading,
    error: budgetError,
    addFunds,
    refreshBudget,
  } = useBudget();

  // Navegación entre módulos ('list' | 'payments' | 'stats')
  const [activeView, setActiveView] = useState('list');
  const [selectedPeriod, setSelectedPeriod] = useState(getCurrentPeriod);
  const [closingMonth, setClosingMonth] = useState(getCurrentPeriod);

  const {
    categories,
    items,
    pendingTotal,
    loading: itemsLoading,
    error: itemsError,
    refreshItems,
    createItem,
    updateItem,
    deleteItem,
    addLink,
    deleteLink,
    markAsPurchased,
    payNextInstallment,
    updateItemVault,
    unmarkAsPurchased,
  } = useItems({ onBudgetChange: refreshBudget });

  const {
    scheduledPayments,
    paymentLogs,
    loading: paymentsLoading,
    error: paymentsError,
    refreshPayments,
    createPayment,
    updatePayment,
    deletePayment,
    markPaymentAsPaid,
    unmarkPaymentAsPaid,
  } = usePayments({ selectedPeriod, onBudgetChange: refreshBudget });

  const {
    pockets,
    totalInPockets,
    loading: pocketsLoading,
    error: pocketsError,
    refreshPockets,
    createPocket,
    updatePocket,
    deletePocket,
    adjustPocketBalance,
  } = usePockets();

  const {
    settings: householdSettings,
    refreshSettings,
    updateSettings,
    splitSharedAmount,
  } = useHouseholdSettings();

  const {
    entries: settlementEntries,
    netBalance: settlementNetBalance,
    debtor: settlementDebtor,
    creditor: settlementCreditor,
    loading: settlementsLoading,
    refreshSettlements,
    addSharedExpense,
    settleDebt,
    deleteLedgerEntry,
    deleteBySource: deleteSettlementBySource,
  } = useSettlements({ splitSharedAmount });

  // Sincronización instantánea multi-dispositivo (Dylan <-> Anny)
  const { isLive } = useRealtimeSync({
    refreshBudget,
    refreshItems,
    refreshPayments,
    refreshPockets,
    refreshSettings,
    refreshSettlements,
  });

  // Compromisos pendientes del mes actual (total para badge + Conjunto para Saldo Libre Real)
  const { currentMonthPendingCount, pendingSharedPayments } = useMemo(() => {
    const current = getCurrentPeriod();
    const { summary } = buildPeriodPayments(
      scheduledPayments,
      paymentLogs,
      current
    );
    return {
      currentMonthPendingCount: summary.pendingCount,
      pendingSharedPayments: summary.pendingByPayer.Conjunto || 0,
    };
  }, [scheduledPayments, paymentLogs]);

  // Saldo Libre Real = En caja - Pagos conjuntos pendientes del mes - Dinero protegido en bolsillos
  const freeBalance = useMemo(
    () => availableBalance - pendingSharedPayments - totalInPockets,
    [availableBalance, pendingSharedPayments, totalInPockets]
  );

  const effectiveFreeBalance = Math.max(0, freeBalance);
  const hasProtectedCommitments =
    pendingSharedPayments > 0 || totalInPockets > 0;

  const {
    recommendedCombo,
    comboTotal,
    remainingAfterCombo,
    allAffordable,
    nextTargetItem,
    amountNeededForTarget,
  } = useRecommendations(items, effectiveFreeBalance);

  const stats = useStats(movements, items, categories);

  const monthlyClosingReport = useMonthlyReport({
    selectedMonth: closingMonth,
    movements,
    items,
    scheduledPayments,
    paymentLogs,
    pockets,
    totalInPockets,
    availableBalance,
    freeBalance,
    householdSettings,
    settlementSummary: {
      netBalance: settlementNetBalance,
      debtor: settlementDebtor,
      creditor: settlementCreditor,
    },
  });

  // Estados de paneles desplegables y modales (Compras, Cuotas y Presupuesto)
  const [isAddFundsOpen, setIsAddFundsOpen] = useState(false);
  const [showPockets, setShowPockets] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [isItemFormOpen, setIsItemFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [detailItemId, setDetailItemId] = useState(null);
  const [purchasingItem, setPurchasingItem] = useState(null);
  const [installmentItemId, setInstallmentItemId] = useState(null);
  const [togglingItemId, setTogglingItemId] = useState(null);
  const [actionError, setActionError] = useState('');

  // Estados de modales (Bolsillos de Ahorro y Regla de Reparto)
  const [isSplitSettingsOpen, setIsSplitSettingsOpen] = useState(false);
  const [isPocketFormOpen, setIsPocketFormOpen] = useState(false);
  const [editingPocket, setEditingPocket] = useState(null);
  const [pocketAdjustTarget, setPocketAdjustTarget] = useState(null);

  // Estados de modales (Pagos Pendientes)
  const [isPaymentFormOpen, setIsPaymentFormOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [paymentDefaultDay, setPaymentDefaultDay] = useState(null);
  const [payingTarget, setPayingTarget] = useState(null);

  // Notificaciones toast discretas
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, variant = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, variant });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Estados de filtros de compras
  const [activeTab, setActiveTab] = useState('pending');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [selectedCriticality, setSelectedCriticality] = useState('Todas');

  const detailItem = useMemo(
    () => items.find((item) => item.id === detailItemId) || null,
    [items, detailItemId]
  );

  const installmentItem = useMemo(
    () => items.find((item) => item.id === installmentItemId) || null,
    [items, installmentItemId]
  );

  const activeCategoryObj = useMemo(
    () =>
      selectedCategory === 'Todas'
        ? null
        : categories.find((c) => Number(c.id) === Number(selectedCategory)) || null,
    [categories, selectedCategory]
  );

  const { pendingCount, purchasedCount, filteredItems } = useMemo(() => {
    let pending = 0;
    let purchased = 0;

    for (const item of items) {
      if (item.is_purchased) purchased += 1;
      else pending += 1;
    }

    const filtered = items
      .filter((item) => {
        const matchesTab =
          activeTab === 'purchased' ? item.is_purchased : !item.is_purchased;
        if (!matchesTab) return false;

        if (
          selectedCategory !== 'Todas' &&
          Number(item.category_id) !== Number(selectedCategory)
        ) {
          return false;
        }

        if (
          selectedCriticality !== 'Todas' &&
          item.criticality !== selectedCriticality
        ) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (!a.is_purchased && !b.is_purchased) {
          const priorityDiff =
            (CRITICALITY_ORDER[a.criticality] || 99) -
            (CRITICALITY_ORDER[b.criticality] || 99);
          if (priorityDiff !== 0) return priorityDiff;
        }
        return new Date(b.created_at) - new Date(a.created_at);
      });

    return {
      pendingCount: pending,
      purchasedCount: purchased,
      filteredItems: filtered,
    };
  }, [items, activeTab, selectedCategory, selectedCriticality]);

  const hasActiveFilters =
    selectedCategory !== 'Todas' || selectedCriticality !== 'Todas';

  async function handleAddFunds(amount, note) {
    const result = await addFunds(amount, note);
    if (!result.error) {
      showToast('Fondos agregados al presupuesto');
    }
    return result;
  }

  function handleRequestPurchase(item) {
    setActionError('');
    setDetailItemId(null);
    setPurchasingItem(item);
  }

  function handleRequestPayInstallment(item) {
    setActionError('');
    setInstallmentItemId(item.id);
  }

  async function handleConfirmPayInstallment(item, installmentData) {
    const result = await payNextInstallment(item, installmentData);
    if (!result.error) {
      const nextNum = (Number(item.paid_installments) || 0) + 1;
      showToast(`Cuota ${nextNum}/${item.installments} de "${item.name}" registrada`);
    }
    return result;
  }

  async function handleUnmarkPurchase(item) {
    setActionError('');
    setTogglingItemId(item.id);
    const result = await unmarkAsPurchased(item);
    if (result.error) {
      setActionError(result.error.message || 'No se pudo revertir la compra.');
    } else {
      await deleteSettlementBySource('item', item.id);
      showToast('Compra revertida al saldo disponible', 'info');
    }
    setTogglingItemId(null);
    return result;
  }

  async function handleTogglePurchase(item) {
    if (!item.is_purchased) {
      handleRequestPurchase(item);
      return;
    }
    await handleUnmarkPurchase(item);
  }

  async function handleConfirmPurchase(item, purchaseData) {
    const result = await markAsPurchased(item, purchaseData);
    if (!result.error) {
      if (
        purchaseData?.deductFromBudget === false &&
        purchaseData?.payer === 'Conjunto' &&
        purchaseData?.paidOutOfPocketBy
      ) {
        await addSharedExpense({
          paidByName: purchaseData.paidOutOfPocketBy,
          amount: purchaseData.actualPrice,
          description: `Compra: ${item.name}`,
          sourceType: 'item',
          sourceId: item.id,
        });
        showToast(
          `"${item.name}" comprado y sumado al cuadre (${purchaseData.paidOutOfPocketBy})`
        );
      } else if (purchaseData?.deductFromBudget === false) {
        showToast(`"${item.name}" marcado como comprado (sin descontar saldo)`);
      } else if (purchaseData?.paymentMethod === 'credito') {
        showToast(`"${item.name}" comprado (1ra cuota descontada del saldo)`);
      } else {
        showToast(`"${item.name}" marcado como comprado`);
      }
    }
    return result;
  }

  function handleOpenCreateModal() {
    setEditingItem(null);
    setIsItemFormOpen(true);
  }

  function handleOpenEditModal(item) {
    setDetailItemId(null);
    setEditingItem(item);
    setIsItemFormOpen(true);
  }

  async function handleSaveItem(formData) {
    if (editingItem) {
      const result = await updateItem(editingItem.id, formData);
      if (!result.error) {
        showToast('Cambios guardados');
      }
      return result;
    }

    const result = await createItem(formData);
    if (!result.error) {
      showToast('Objeto agregado a la lista');
    }
    return result;
  }

  async function handleDeleteItem(itemId) {
    const result = await deleteItem(itemId);
    if (!result.error) {
      await deleteSettlementBySource('item', itemId);
      showToast('Objeto eliminado', 'info');
    }
    return result;
  }

  async function handleAddLink(itemId, linkData) {
    const result = await addLink(itemId, linkData);
    if (!result.error) {
      showToast('Enlace guardado');
    }
    return result;
  }

  async function handleDeleteLink(linkId) {
    const result = await deleteLink(linkId);
    if (!result.error) {
      showToast('Enlace eliminado', 'info');
    }
    return result;
  }

  async function handleUpdateVault(item, vaultData) {
    const result = await updateItemVault(item, vaultData);
    if (!result.error) {
      showToast('Factura y garantía actualizadas');
    }
    return result;
  }

  async function handleSaveSplitSettings(nextSettings) {
    const result = await updateSettings(nextSettings);
    if (!result.error) {
      showToast(
        `Reparto actualizado (${result.data.dylan_percentage}% / ${result.data.anny_percentage}%)`
      );
    }
    return result;
  }

  // Handlers de Cuadre de Cuentas
  async function handleAddManualSharedExpense(expenseData) {
    const result = await addSharedExpense(expenseData);
    if (!result.error) {
      showToast('Gasto compartido registrado en el cuadre');
    }
    return result;
  }

  async function handleSettleDebt(settleData) {
    const result = await settleDebt(settleData);
    if (!result.error) {
      showToast('Abono registrado en el cuadre de cuentas');
    }
    return result;
  }

  async function handleDeleteSettlementEntry(entryId) {
    const result = await deleteLedgerEntry(entryId);
    if (!result.error) {
      showToast('Registro eliminado del cuadre', 'info');
    }
    return result;
  }

  // Handlers de Bolsillos de Ahorro
  function handleOpenCreatePocket() {
    setEditingPocket(null);
    setIsPocketFormOpen(true);
  }

  function handleOpenEditPocket(pocket) {
    setEditingPocket(pocket);
    setIsPocketFormOpen(true);
  }

  async function handleSavePocket(formData) {
    if (editingPocket) {
      const result = await updatePocket(editingPocket.id, formData);
      if (!result.error) {
        showToast('Bolsillo actualizado');
      }
      return result;
    }

    const result = await createPocket(formData);
    if (!result.error) {
      showToast('Bolsillo creado');
    }
    return result;
  }

  async function handleDeletePocket(pocketId) {
    const result = await deletePocket(pocketId);
    if (!result.error) {
      showToast('Bolsillo eliminado y saldo liberado', 'info');
    }
    return result;
  }

  async function handleConfirmPocketAdjust(pocket, delta) {
    const result = await adjustPocketBalance(
      pocket,
      delta,
      effectiveFreeBalance
    );
    if (!result.error) {
      showToast(
        delta > 0
          ? `Dinero reservado en "${pocket.name}"`
          : `Dinero liberado desde "${pocket.name}"`,
        delta > 0 ? 'success' : 'info'
      );
    }
    return result;
  }

  // Handlers de Pagos Pendientes
  function handleOpenCreatePayment(period, day = null) {
    if (period) setSelectedPeriod(period);
    setPaymentDefaultDay(day);
    setEditingPayment(null);
    setIsPaymentFormOpen(true);
  }

  function handleOpenEditPayment(payment) {
    setEditingPayment(payment);
    setIsPaymentFormOpen(true);
  }

  async function handleSavePayment(formData) {
    if (editingPayment) {
      const result = await updatePayment(editingPayment.id, formData);
      if (!result.error) {
        showToast('Pago programado actualizado');
      }
      return result;
    }

    const result = await createPayment(formData);
    if (!result.error) {
      showToast('Pago programado creado');
    }
    return result;
  }

  async function handleDeletePayment(paymentId) {
    const result = await deletePayment(paymentId);
    if (!result.error) {
      showToast('Pago programado eliminado', 'info');
    }
    return result;
  }

  function handleRequestPay(payment, period, periodLabel) {
    setActionError('');
    setPayingTarget({ payment, period, periodLabel });
  }

  async function handleConfirmPay(payment, period, payData) {
    const result = await markPaymentAsPaid(payment, period, payData);
    if (!result.error) {
      if (
        payData.deductFromBudget === false &&
        payData.payer === 'Conjunto' &&
        payData.paidOutOfPocketBy
      ) {
        await addSharedExpense({
          paidByName: payData.paidOutOfPocketBy,
          amount: payData.actualAmount,
          description: `Pago (${period}): ${payment.title}`,
          sourceType: 'payment',
          sourceId: result.data?.id || payment.id,
        });
        showToast(
          `Pago de "${payment.title}" sumado al cuadre (${payData.paidOutOfPocketBy})`
        );
      } else {
        showToast(
          payData.deductFromBudget
            ? `Pago de "${payment.title}" registrado y descontado`
            : `Pago de "${payment.title}" registrado`
        );
      }
    }
    return result;
  }

  async function handleUnmarkPay(payment, period) {
    const targetLog = paymentLogs.find(
      (l) => l.payment_id === payment.id && l.period === period
    );
    setActionError('');
    const result = await unmarkPaymentAsPaid(payment, period);
    if (result.error) {
      setActionError(result.error.message || 'No se pudo revertir el pago.');
    } else {
      if (targetLog?.id) {
        await deleteSettlementBySource('payment', targetLog.id);
      }
      showToast('Pago revertido a pendiente', 'info');
    }
    return result;
  }

  const headerLoading = budgetLoading || paymentsLoading || pocketsLoading;
  const combinedError =
    actionError || budgetError || itemsError || paymentsError || pocketsError;

  const sharedTopPanels = (
    <>
      <InstallPwaBanner />

      <BudgetHeader
        availableBalance={availableBalance}
        pendingSharedPayments={pendingSharedPayments}
        totalInPockets={totalInPockets}
        freeBalance={freeBalance}
        pendingTotal={pendingTotal}
        settlementSummary={{
          netBalance: settlementNetBalance,
          debtor: settlementDebtor,
          creditor: settlementCreditor,
        }}
        loading={headerLoading}
        showHistory={showHistory}
        showPockets={showPockets}
        pocketsCount={pockets.length}
        movementsCount={movements.length}
        onAddFunds={() => setIsAddFundsOpen(true)}
        onTogglePockets={() => setShowPockets((prev) => !prev)}
        onToggleHistory={() => setShowHistory((prev) => !prev)}
        onOpenSettlements={() => setActiveView('stats')}
      />

      {showPockets && (
        <PocketsSection
          pockets={pockets}
          totalInPockets={totalInPockets}
          freeBalance={effectiveFreeBalance}
          loading={pocketsLoading}
          onCreatePocket={handleOpenCreatePocket}
          onEditPocket={handleOpenEditPocket}
          onRequestDeposit={(pocket) =>
            setPocketAdjustTarget({ pocket, mode: 'deposit' })
          }
          onRequestWithdraw={(pocket) =>
            setPocketAdjustTarget({ pocket, mode: 'withdraw' })
          }
        />
      )}

      {combinedError && (
        <div role="alert" className="alert-error rounded-2xl px-3.5 py-3">
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.8}
          />
          <span>{combinedError}</span>
        </div>
      )}

      {showHistory && (
        <MovementsHistory movements={movements} loading={budgetLoading} />
      )}
    </>
  );

  return (
    <Layout
      activeView={activeView}
      onNavigate={setActiveView}
      pendingPaymentsCount={currentMonthPendingCount}
      isRealtimeLive={isLive}
      onOpenSplitSettings={() => setIsSplitSettingsOpen(true)}
    >
      {activeView === 'stats' ? (
        <StatsSection
          stats={stats}
          settings={householdSettings}
          splitSharedAmount={splitSharedAmount}
          settlementProps={{
            entries: settlementEntries,
            netBalance: settlementNetBalance,
            debtor: settlementDebtor,
            creditor: settlementCreditor,
            loading: settlementsLoading,
            onAddManualExpense: handleAddManualSharedExpense,
            onSettleDebt: handleSettleDebt,
            onDeleteEntry: handleDeleteSettlementEntry,
          }}
          closingProps={{
            reportData: monthlyClosingReport,
            selectedMonth: closingMonth,
            onMonthChange: setClosingMonth,
            onNotify: showToast,
          }}
          wrappedSources={{
            items,
            categories,
            movements,
            paymentLogs,
            scheduledPayments,
          }}
          loading={budgetLoading || itemsLoading}
          onBack={() => setActiveView('list')}
          onAddFunds={() => setIsAddFundsOpen(true)}
          onOpenDetail={(target) => setDetailItemId(target.id)}
          onRequestPayInstallment={handleRequestPayInstallment}
          onOpenSplitSettings={() => setIsSplitSettingsOpen(true)}
        />
      ) : activeView === 'payments' ? (
        <div className="space-y-4">
          {sharedTopPanels}

          <PaymentsSection
            scheduledPayments={scheduledPayments}
            paymentLogs={paymentLogs}
            settings={householdSettings}
            splitSharedAmount={splitSharedAmount}
            loading={paymentsLoading}
            selectedPeriod={selectedPeriod}
            onPeriodChange={setSelectedPeriod}
            onOpenCreate={handleOpenCreatePayment}
            onOpenEdit={handleOpenEditPayment}
            onRequestPay={handleRequestPay}
            onUnmarkPay={handleUnmarkPay}
          />
        </div>
      ) : (
        <div className="space-y-4">
          {sharedTopPanels}

          {!headerLoading && !itemsLoading && (
            <RecommendationsCard
              availableBalance={effectiveFreeBalance}
              hasProtectedCommitments={hasProtectedCommitments}
              pendingCount={pendingCount}
              recommendedCombo={recommendedCombo}
              comboTotal={comboTotal}
              remainingAfterCombo={remainingAfterCombo}
              allAffordable={allAffordable}
              nextTargetItem={nextTargetItem}
              amountNeededForTarget={amountNeededForTarget}
              onOpenDetail={(target) => setDetailItemId(target.id)}
              onTogglePurchase={handleTogglePurchase}
            />
          )}

          {/* Sección de Lista de Objetos */}
          <section className="space-y-3.5 pt-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                Lista de compras
              </h2>

              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="btn-primary shrink-0 px-3.5 py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                Nuevo objeto
              </button>
            </div>

            <FilterBar
              activeTab={activeTab}
              onTabChange={setActiveTab}
              pendingCount={pendingCount}
              purchasedCount={purchasedCount}
              categories={categories}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              selectedCriticality={selectedCriticality}
              onCriticalityChange={setSelectedCriticality}
            />

            {itemsLoading ? (
              <div className="space-y-2.5 pt-1">
                <div className="h-16 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
                <div className="h-16 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
                <div className="h-16 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="liquid-glass flex flex-col items-center justify-center px-5 py-10 text-center">
                {items.length === 0 ? (
                  <>
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
                      <ShoppingBag className="h-5 w-5" strokeWidth={1.8} />
                    </div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      Tu lista del hogar está vacía
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-[var(--text-secondary)]">
                      Agrega los primeros objetos que Dylan y Anny planean comprar
                      para el hogar.
                    </p>
                    <button
                      type="button"
                      onClick={handleOpenCreateModal}
                      className="btn-primary mt-4 py-2 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                      Crear primer objeto
                    </button>
                  </>
                ) : hasActiveFilters ? (
                  <>
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                      <FilterX className="h-5 w-5" strokeWidth={1.8} />
                    </div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      Sin resultados para este filtro
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-[var(--text-secondary)]">
                      No hay objetos{' '}
                      {activeTab === 'purchased' ? 'comprados' : 'pendientes'}
                      {activeCategoryObj
                        ? ` en ${activeCategoryObj.emoji} ${activeCategoryObj.name}`
                        : ''}
                      {selectedCriticality !== 'Todas'
                        ? ` con prioridad "${selectedCriticality}"`
                        : ''}
                      .
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory('Todas');
                          setSelectedCriticality('Todas');
                        }}
                        className="btn-secondary py-2 text-xs"
                      >
                        Ver todos
                      </button>
                      {activeTab === 'pending' && (
                        <button
                          type="button"
                          onClick={handleOpenCreateModal}
                          className="btn-primary py-2 text-xs"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                          Agregar aquí
                        </button>
                      )}
                    </div>
                  </>
                ) : activeTab === 'pending' && purchasedCount > 0 ? (
                  <>
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--income-bg)] text-[var(--income-text)]">
                      <CheckCircle2 className="h-5 w-5" strokeWidth={1.8} />
                    </div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      ¡Todo al día!
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-[var(--text-secondary)]">
                      Ya compraron todos los objetos pendientes de la lista.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                      <ShoppingBag className="h-5 w-5" strokeWidth={1.8} />
                    </div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      Aún no hay compras registradas
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-[var(--text-secondary)]">
                      Cuando marquen un objeto como comprado, aparecerá en esta
                      pestaña.
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-2.5 pt-0.5">
                {filteredItems.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    toggling={togglingItemId === item.id}
                    onRequestPurchase={handleRequestPurchase}
                    onRequestPayInstallment={handleRequestPayInstallment}
                    onUnmarkPurchase={handleUnmarkPurchase}
                    onOpenDetail={(target) => setDetailItemId(target.id)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Modales */}
      <AddFundsModal
        isOpen={isAddFundsOpen}
        onClose={() => setIsAddFundsOpen(false)}
        onSave={handleAddFunds}
      />

      <SplitSettingsModal
        isOpen={isSplitSettingsOpen}
        settings={householdSettings}
        onClose={() => setIsSplitSettingsOpen(false)}
        onSave={handleSaveSplitSettings}
      />

      <PocketFormModal
        isOpen={isPocketFormOpen}
        initialPocket={editingPocket}
        onClose={() => {
          setIsPocketFormOpen(false);
          setEditingPocket(null);
        }}
        onSave={handleSavePocket}
        onDelete={handleDeletePocket}
      />

      <PocketAdjustModal
        target={pocketAdjustTarget}
        freeBalance={effectiveFreeBalance}
        onClose={() => setPocketAdjustTarget(null)}
        onConfirm={handleConfirmPocketAdjust}
      />

      <ItemFormModal
        isOpen={isItemFormOpen}
        initialItem={editingItem}
        categories={categories}
        defaultCategoryId={selectedCategory}
        onClose={() => {
          setIsItemFormOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
      />

      <ItemDetailModal
        item={detailItem}
        onClose={() => setDetailItemId(null)}
        onEdit={handleOpenEditModal}
        onDeleteItem={handleDeleteItem}
        onAddLink={handleAddLink}
        onDeleteLink={handleDeleteLink}
        onRequestPurchase={handleRequestPurchase}
        onRequestPayInstallment={handleRequestPayInstallment}
        onUpdateVault={handleUpdateVault}
        onUnmarkPurchase={handleUnmarkPurchase}
      />

      <PurchaseConfirmModal
        item={purchasingItem}
        onClose={() => setPurchasingItem(null)}
        onConfirm={handleConfirmPurchase}
      />

      <PayInstallmentModal
        item={installmentItem}
        onClose={() => setInstallmentItemId(null)}
        onConfirm={handleConfirmPayInstallment}
      />

      <PaymentFormModal
        isOpen={isPaymentFormOpen}
        initialPayment={editingPayment}
        defaultPeriod={selectedPeriod}
        defaultDay={paymentDefaultDay}
        onClose={() => {
          setIsPaymentFormOpen(false);
          setEditingPayment(null);
          setPaymentDefaultDay(null);
        }}
        onSave={handleSavePayment}
        onDelete={handleDeletePayment}
      />

      <PayConfirmModal
        payment={payingTarget?.payment || null}
        period={payingTarget?.period || selectedPeriod}
        periodLabel={payingTarget?.periodLabel || ''}
        onClose={() => setPayingTarget(null)}
        onConfirm={handleConfirmPay}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </Layout>
  );
}

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-4">
        <div className="liquid-glass-floating flex h-12 w-12 items-center justify-center rounded-3xl">
          <Loader2
            className="h-5 w-5 animate-spin text-[var(--accent-primary)]"
            strokeWidth={1.9}
          />
        </div>
        <p className="text-xs font-medium text-[var(--text-secondary)]">
          Cargando sesión...
        </p>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return <AuthenticatedView />;
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </AuthProvider>
  );
}
