import { useEffect, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Loader2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PAYMENT_CATEGORY_EMOJI } from '../hooks/usePayments';
import { formatCurrency } from '../utils/formatters';

const PAYER_OPTIONS = ['Dylan', 'Anny', 'Conjunto'];
const POCKET_PAYERS = ['Dylan', 'Anny'];

export default function PayConfirmModal({
  payment,
  period,
  periodLabel,
  onClose,
  onConfirm,
}) {
  const { profile } = useAuth();
  const defaultCurrentPerson = profile?.name === 'Anny' ? 'Anny' : 'Dylan';

  const [actualAmount, setActualAmount] = useState('');
  const [payer, setPayer] = useState('Conjunto');
  const [deductFromBudget, setDeductFromBudget] = useState(true);
  const [paidOutOfPocketBy, setPaidOutOfPocketBy] =
    useState(defaultCurrentPerson);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (payment) {
      setActualAmount(
        payment.amount !== null && payment.amount !== undefined
          ? String(payment.amount)
          : ''
      );
      setPayer(payment.payer || 'Conjunto');
      setDeductFromBudget(true);
      setPaidOutOfPocketBy(defaultCurrentPerson);
      setErrorMessage('');
      setSubmitting(false);
    }
  }, [payment, defaultCurrentPerson]);

  useEffect(() => {
    if (!payment) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [payment, submitting, onClose]);

  if (!payment) return null;

  const numericAmount = Number(actualAmount);
  const isValidAmount =
    actualAmount !== '' && Number.isFinite(numericAmount) && numericAmount >= 0;
  const emoji = PAYMENT_CATEGORY_EMOJI[payment.category] || '📌';

  const prevMonthAmount =
    payment.frequency === 'mensual' &&
      payment.previousMonthAmount !== null &&
      payment.previousMonthAmount !== undefined &&
      Number(payment.previousMonthAmount) > 0
      ? Number(payment.previousMonthAmount)
      : null;

  const liveVariationPercent =
    prevMonthAmount !== null && isValidAmount
      ? Math.round(((numericAmount - prevMonthAmount) / prevMonthAmount) * 100)
      : null;

  async function handleSubmit(event) {
    event.preventDefault();

    if (!isValidAmount) {
      setErrorMessage('Ingresa el valor real pagado.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    const { error } = await onConfirm(payment, period, {
      actualAmount: Math.round(numericAmount),
      payer,
      deductFromBudget,
      paidOutOfPocketBy:
        payer === 'Conjunto' && !deductFromBudget ? paidOutOfPocketBy : null,
    });

    if (error) {
      setErrorMessage(error.message || 'No se pudo registrar el pago.');
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    onClose();
  }

  return (
    <div
      className="modal-backdrop-glass"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-confirm-title"
        className="modal-panel-glass max-h-[90dvh] w-full max-w-sm overflow-y-auto p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="h-5 w-5 text-[var(--accent-primary)]"
              strokeWidth={1.9}
            />
            <div>
              <h2
                id="pay-confirm-title"
                className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
              >
                Registrar pago
              </h2>
              <p className="text-xs capitalize text-[var(--text-secondary)]">
                Periodo: {periodLabel || period}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Cerrar modal"
            className="liquid-glass-pill inline-flex h-8 w-8 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5">
            <p className="truncate text-sm font-medium text-[var(--text-primary)]">
              <span aria-hidden="true" className="mr-1.5">
                {emoji}
              </span>
              {payment.title}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Estimado:{' '}
              <span className="font-semibold text-[var(--text-primary)]">
                {formatCurrency(payment.amount)}
              </span>
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="paid-actual-amount"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Monto real pagado
              </label>
              {isValidAmount && (
                <span className="text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                  {formatCurrency(numericAmount)}
                </span>
              )}
            </div>

            <input
              id="paid-actual-amount"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={actualAmount}
              onChange={(e) => {
                setActualAmount(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              autoFocus
              disabled={submitting}
              className="input-base"
            />

            {prevMonthAmount !== null && liveVariationPercent !== null && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium tabular-nums ${liveVariationPercent > 5
                    ? 'bg-[var(--expense-bg)] text-[var(--expense-text)]'
                    : liveVariationPercent < 0
                      ? 'bg-[var(--income-bg)] text-[var(--income-text)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                  }`}
              >
                <span>Mes anterior: {formatCurrency(prevMonthAmount)}</span>
                <span aria-hidden="true">·</span>
                <strong>
                  {liveVariationPercent > 0
                    ? `↑ +${liveVariationPercent}%`
                    : liveVariationPercent < 0
                      ? `↓ ${liveVariationPercent}%`
                      : '= 0%'}
                </strong>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[var(--text-secondary)]">
              ¿Quién realizó el pago?
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {PAYER_OPTIONS.map((option) => {
                const isSelected = payer === option;
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={submitting}
                    onClick={() => setPayer(option)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition ${isSelected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                      }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 p-3">
            <button
              type="button"
              role="checkbox"
              aria-checked={deductFromBudget}
              disabled={submitting}
              onClick={() => setDeductFromBudget((prev) => !prev)}
              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${deductFromBudget
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-input)]'
                }`}
            >
              {deductFromBudget && <Check className="h-3 w-3" strokeWidth={2.5} />}
            </button>

            <div className="min-w-0 text-xs">
              <p className="font-medium text-[var(--text-primary)]">
                Descontar del presupuesto general
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                {deductFromBudget && isValidAmount
                  ? `Se descontarán ${formatCurrency(Math.round(numericAmount))} del saldo disponible.`
                  : 'No se descontará del saldo general en caja.'}
              </p>
            </div>
          </label>

          {payer === 'Conjunto' && !deductFromBudget && (
            <div className="space-y-2 rounded-2xl border border-[var(--glass-border)] bg-[var(--accent-soft)] p-3 shadow-[inset_0_1px_0_var(--glass-highlight)]">
              <span className="block text-xs font-medium text-[var(--accent-text)]">
                ¿Quién lo pagó de su bolsillo?
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {POCKET_PAYERS.map((person) => {
                  const isSelected = paidOutOfPocketBy === person;
                  return (
                    <button
                      key={person}
                      type="button"
                      disabled={submitting}
                      onClick={() => setPaidOutOfPocketBy(person)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${isSelected
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-subtle'
                          : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                    >
                      {person}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[var(--accent-text)] opacity-90">
                Se registrará automáticamente en el cuadre de cuentas.
              </p>
            </div>
          )}

          {errorMessage && (
            <div role="alert" className="alert-error">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.8}
              />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="btn-secondary flex-1"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary flex-1"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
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
  );
}
