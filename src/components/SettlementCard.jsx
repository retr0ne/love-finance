import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HandCoins,
  Loader2,
  Plus,
  ReceiptText,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { calculateSplitShare } from '../hooks/useHouseholdSettings';
import { formatCurrency, formatShortDate } from '../utils/formatters';

const PEOPLE = ['Dylan', 'Anny'];

export default function SettlementCard({
  entries = [],
  netBalance = 0,
  debtor = null,
  creditor = null,
  settings,
  splitSharedAmount,
  loading = false,
  onAddManualExpense,
  onSettleDebt,
  onDeleteEntry,
}) {
  const { profile } = useAuth();
  const defaultCurrentPerson = profile?.name === 'Anny' ? 'Anny' : 'Dylan';

  const [showHistory, setShowHistory] = useState(false);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Modal Saldar Cuenta
  const [isSettleOpen, setIsSettleOpen] = useState(false);
  const [settleAmount, setSettleAmount] = useState('');
  const [settleNote, setSettleNote] = useState('');
  const [savingSettle, setSavingSettle] = useState(false);
  const [settleError, setSettleError] = useState('');

  // Modal + Gasto Manual
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [manualDescription, setManualDescription] = useState('');
  const [manualAmount, setManualAmount] = useState('');
  const [manualPaidBy, setManualPaidBy] = useState(defaultCurrentPerson);
  const [savingManual, setSavingManual] = useState(false);
  const [manualError, setManualError] = useState('');

  useEffect(() => {
    if (isSettleOpen) {
      setSettleAmount(netBalance > 0 ? String(netBalance) : '');
      setSettleNote('');
      setSettleError('');
      setSavingSettle(false);
    }
  }, [isSettleOpen, netBalance]);

  useEffect(() => {
    if (isManualOpen) {
      setManualDescription('');
      setManualAmount('');
      setManualPaidBy(defaultCurrentPerson);
      setManualError('');
      setSavingManual(false);
    }
  }, [isManualOpen, defaultCurrentPerson]);

  const dylanPct = settings?.dylan_percentage ?? 50;
  const annyPct = settings?.anny_percentage ?? 50;
  const computeSplit =
    splitSharedAmount || ((amt) => calculateSplitShare(amt, dylanPct));

  const numericManualAmount = Number(manualAmount);
  const validManualAmount =
    manualAmount !== '' &&
    Number.isFinite(numericManualAmount) &&
    numericManualAmount > 0;
  const manualPreviewShares = validManualAmount
    ? computeSplit(numericManualAmount)
    : null;

  async function handleConfirmSettle(event) {
    event.preventDefault();
    if (!debtor) return;

    const num = Math.round(Number(settleAmount));
    if (!Number.isFinite(num) || num <= 0) {
      setSettleError('Ingresa un monto válido mayor a cero.');
      return;
    }

    setSavingSettle(true);
    setSettleError('');

    const { error } = await onSettleDebt({
      fromUser: debtor,
      amount: num,
      note: settleNote,
    });

    if (error) {
      setSettleError(error.message || 'No se pudo registrar el abono.');
      setSavingSettle(false);
      return;
    }

    setSavingSettle(false);
    setIsSettleOpen(false);
  }

  async function handleConfirmManualExpense(event) {
    event.preventDefault();

    if (!manualDescription.trim()) {
      setManualError('Ingresa una descripción breve del gasto.');
      return;
    }
    if (!validManualAmount) {
      setManualError('Ingresa un monto mayor a cero.');
      return;
    }

    setSavingManual(true);
    setManualError('');

    const { error } = await onAddManualExpense({
      paidByName: manualPaidBy,
      amount: Math.round(numericManualAmount),
      description: manualDescription.trim(),
      sourceType: 'manual',
    });

    if (error) {
      setManualError(error.message || 'No se pudo guardar el gasto compartido.');
      setSavingManual(false);
      return;
    }

    setSavingManual(false);
    setIsManualOpen(false);
  }

  async function handleRemoveEntry(entryId) {
    setDeletingId(entryId);
    await onDeleteEntry(entryId);
    setDeletingId(null);
    setConfirmingDeleteId(null);
  }

  if (loading) {
    return (
      <section className="liquid-glass h-28 animate-pulse rounded-3xl p-4" />
    );
  }

  return (
    <>
      <section className="liquid-glass space-y-3.5 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HandCoins
              className="h-4 w-4 text-[var(--accent-primary)]"
              strokeWidth={1.9}
            />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Cuadre de cuentas
            </h2>
          </div>

          <span className="text-[11px] tabular-nums text-[var(--text-secondary)]">
            Regla {dylanPct}% / {annyPct}%
          </span>
        </div>

        {/* Estado principal: A mano vs Deuda activa */}
        {netBalance === 0 || !debtor || !creditor ? (
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--income-bg)] text-[var(--income-text)]">
                <CheckCircle2 className="h-4 w-4" strokeWidth={2} />
              </span>
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Están a mano ($0)
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Sin saldos pendientes de bolsillo propio
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsManualOpen(true)}
              className="liquid-glass-pill inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              Gasto manual
            </button>
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--accent-soft)] p-3.5 shadow-[inset_0_1px_0_var(--glass-highlight)]">
            <div className="space-y-0.5">
              <p className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[var(--accent-text)]">
                <strong>{debtor}</strong>
                <ArrowRight className="h-3.5 w-3.5 opacity-75" strokeWidth={2} />
                <strong>{creditor}</strong>
              </p>
              <p className="text-base font-bold tracking-tight text-[var(--text-primary)] sm:text-lg">
                {debtor} le debe{' '}
                <span className="tabular-nums text-[var(--accent-text)]">
                  {formatCurrency(netBalance)}
                </span>{' '}
                a {creditor}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSettleOpen(true)}
                className="btn-primary px-3.5 py-2 text-xs"
              >
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                Saldar cuenta
              </button>

              <button
                type="button"
                onClick={() => setIsManualOpen(true)}
                className="liquid-glass-pill inline-flex items-center gap-1 bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                Gasto manual
              </button>
            </div>
          </div>
        )}

        {/* Desplegable discreto: Ver historial de cuadres */}
        {entries.length > 0 && (
          <div className="pt-0.5">
            <button
              type="button"
              aria-expanded={showHistory}
              onClick={() => setShowHistory((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-xl px-1 py-1 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              <span className="inline-flex items-center gap-1.5">
                <ReceiptText className="h-3.5 w-3.5" strokeWidth={1.8} />
                {showHistory
                  ? 'Ocultar historial de cuadres'
                  : `Ver historial de cuadres (${entries.length})`}
              </span>
              {showHistory ? (
                <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.8} />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.8} />
              )}
            </button>

            {showHistory && (
              <ul className="mt-2 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-1">
                {entries.slice(0, 20).map((entry) => {
                  const isSettlement = entry.type === 'settlement';
                  const isConfirming = confirmingDeleteId === entry.id;

                  return (
                    <li key={entry.id} className="py-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-[var(--text-primary)]">
                            {entry.description}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                            {isSettlement ? (
                              <span className="text-[var(--income-text)]">
                                Abono de {entry.paid_by_name}
                              </span>
                            ) : (
                              <span>
                                Pagó <strong>{entry.paid_by_name}</strong> ·
                                Dylan {formatCurrency(entry.dylan_share)} / Anny{' '}
                                {formatCurrency(entry.anny_share)}
                              </span>
                            )}{' '}
                            · {formatShortDate(entry.created_at)}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span
                            className={`font-semibold tabular-nums ${
                              isSettlement
                                ? 'text-[var(--income-text)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {formatCurrency(entry.amount)}
                          </span>

                          {isConfirming ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingId === entry.id}
                                onClick={() => setConfirmingDeleteId(null)}
                                className="liquid-glass-pill px-2 py-0.5 text-[10px]"
                              >
                                No
                              </button>
                              <button
                                type="button"
                                disabled={deletingId === entry.id}
                                onClick={() => handleRemoveEntry(entry.id)}
                                className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-medium text-white"
                              >
                                {deletingId === entry.id ? '...' : 'Borrar'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmingDeleteId(entry.id)}
                              aria-label="Eliminar registro"
                              className="rounded-full p-1 text-[var(--text-secondary)] transition hover:bg-[var(--error-bg)] hover:text-[var(--error-text)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Modal breve: Saldar cuenta (total o abono parcial) */}
      {isSettleOpen && debtor && creditor && (
        <div
          className="modal-backdrop-glass"
          onClick={() => {
            if (!savingSettle) setIsSettleOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="settle-debt-title"
            className="modal-panel-glass max-h-[90dvh] w-full max-w-sm overflow-y-auto p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h3
                  id="settle-debt-title"
                  className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
                >
                  Saldar cuenta
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Pago directo de {debtor} a {creditor}
                </p>
              </div>
              <button
                type="button"
                disabled={savingSettle}
                onClick={() => setIsSettleOpen(false)}
                aria-label="Cerrar modal"
                className="liquid-glass-pill inline-flex h-8 w-8 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>

            <form onSubmit={handleConfirmSettle} className="mt-4 space-y-4" noValidate>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="settle-amount"
                    className="font-medium text-[var(--text-secondary)]"
                  >
                    Monto a saldar (permite abonos parciales)
                  </label>
                  {Number(settleAmount) > 0 && (
                    <span className="font-semibold tabular-nums text-[var(--income-text)]">
                      {formatCurrency(Number(settleAmount))}
                    </span>
                  )}
                </div>
                <input
                  id="settle-amount"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  value={settleAmount}
                  onChange={(e) => {
                    setSettleAmount(e.target.value);
                    if (settleError) setSettleError('');
                  }}
                  autoFocus
                  disabled={savingSettle}
                  className="input-base"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="settle-note"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Nota <span className="opacity-70">(opcional)</span>
                </label>
                <input
                  id="settle-note"
                  type="text"
                  maxLength={80}
                  placeholder="Ej. Transferencia Nequi / Bancolombia"
                  value={settleNote}
                  onChange={(e) => setSettleNote(e.target.value)}
                  disabled={savingSettle}
                  className="input-base"
                />
              </div>

              {settleError && (
                <div role="alert" className="alert-error">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{settleError}</span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={savingSettle}
                  onClick={() => setIsSettleOpen(false)}
                  className="btn-secondary flex-1"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingSettle}
                  className="btn-primary flex-1"
                >
                  {savingSettle ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    'Confirmar pago'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal breve: + Gasto manual en conjunto */}
      {isManualOpen && (
        <div
          className="modal-backdrop-glass"
          onClick={() => {
            if (!savingManual) setIsManualOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="manual-shared-title"
            className="modal-panel-glass max-h-[90dvh] w-full max-w-sm overflow-y-auto p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h3
                  id="manual-shared-title"
                  className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
                >
                  Gasto compartido manual
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Anota un gasto en conjunto pagado de bolsillo
                </p>
              </div>
              <button
                type="button"
                disabled={savingManual}
                onClick={() => setIsManualOpen(false)}
                aria-label="Cerrar modal"
                className="liquid-glass-pill inline-flex h-8 w-8 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>

            <form
              onSubmit={handleConfirmManualExpense}
              className="mt-4 space-y-4"
              noValidate
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="manual-expense-desc"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Concepto
                </label>
                <input
                  id="manual-expense-desc"
                  type="text"
                  maxLength={90}
                  placeholder="Ej. Domicilio supermercado, Farmacia..."
                  value={manualDescription}
                  onChange={(e) => {
                    setManualDescription(e.target.value);
                    if (manualError) setManualError('');
                  }}
                  autoFocus
                  disabled={savingManual}
                  className="input-base"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="manual-expense-amount"
                    className="font-medium text-[var(--text-secondary)]"
                  >
                    Monto total
                  </label>
                  {validManualAmount && (
                    <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                      {formatCurrency(numericManualAmount)}
                    </span>
                  )}
                </div>
                <input
                  id="manual-expense-amount"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  placeholder="Ej. 85000"
                  value={manualAmount}
                  onChange={(e) => {
                    setManualAmount(e.target.value);
                    if (manualError) setManualError('');
                  }}
                  disabled={savingManual}
                  className="input-base"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  ¿Quién lo pagó de su bolsillo?
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {PEOPLE.map((person) => {
                    const isSelected = manualPaidBy === person;
                    return (
                      <button
                        key={person}
                        type="button"
                        disabled={savingManual}
                        onClick={() => setManualPaidBy(person)}
                        className={`rounded-full border px-3 py-2 text-xs font-medium transition ${
                          isSelected
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                            : 'liquid-glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {person}
                      </button>
                    );
                  })}
                </div>
              </div>

              {manualPreviewShares && (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-[11px] tabular-nums text-[var(--text-secondary)]">
                  Reparto ({dylanPct}%/{annyPct}%): Dylan{' '}
                  <strong className="text-[var(--text-primary)]">
                    {formatCurrency(manualPreviewShares.dylanShare)}
                  </strong>{' '}
                  · Anny{' '}
                  <strong className="text-[var(--text-primary)]">
                    {formatCurrency(manualPreviewShares.annyShare)}
                  </strong>
                </div>
              )}

              {manualError && (
                <div role="alert" className="alert-error">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{manualError}</span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={savingManual}
                  onClick={() => setIsManualOpen(false)}
                  className="btn-secondary flex-1"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingManual}
                  className="btn-primary flex-1"
                >
                  {savingManual ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    'Registrar gasto'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
