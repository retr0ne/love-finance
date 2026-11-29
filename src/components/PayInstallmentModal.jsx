import { useEffect, useState } from 'react';
import { AlertCircle, Check, CreditCard, Loader2, X } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function PayInstallmentModal({ item, onClose, onConfirm }) {
  const [amount, setAmount] = useState('');
  const [deductFromBudget, setDeductFromBudget] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (item) {
      const totalValue = Number(item.actual_price || item.budget) || 0;
      const totalInst = Math.max(1, Number(item.installments) || 1);
      const estimatedQuota = Math.round(totalValue / totalInst);
      setAmount(String(estimatedQuota));
      setDeductFromBudget(true);
      setErrorMessage('');
      setSubmitting(false);
    }
  }, [item]);

  useEffect(() => {
    if (!item) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, submitting, onClose]);

  if (!item) return null;

  const totalInstallments = Number(item.installments) || 1;
  const currentPaid = Number(item.paid_installments) || 0;
  const nextNumber = Math.min(totalInstallments, currentPaid + 1);

  const numericAmount = Number(amount);
  const isValidAmount =
    amount !== '' && Number.isFinite(numericAmount) && numericAmount >= 0;

  async function handleSubmit(event) {
    event.preventDefault();

    if (!isValidAmount) {
      setErrorMessage('Ingresa un valor válido para la cuota.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    const { error } = await onConfirm(item, {
      amount: Math.round(numericAmount),
      deductFromBudget,
    });

    if (error) {
      setErrorMessage(error.message || 'No se pudo registrar la cuota.');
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
        aria-labelledby="pay-installment-title"
        className="modal-panel-glass max-h-[90dvh] w-full max-w-sm overflow-y-auto p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <CreditCard
              className="h-5 w-5 text-[var(--accent-primary)]"
              strokeWidth={1.9}
            />
            <div>
              <h2
                id="pay-installment-title"
                className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
              >
                Pagar cuota {nextNumber} de {totalInstallments}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Encargado: {item.payer || 'Conjunto'}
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
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5">
            <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
              {item.categories?.emoji || '📦'} {item.name}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Avance actual: {currentPaid} de {totalInstallments} cuotas pagadas
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="installment-amount"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Valor de la cuota
              </label>
              {isValidAmount && (
                <span className="text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                  {formatCurrency(numericAmount)}
                </span>
              )}
            </div>
            <input
              id="installment-amount"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              autoFocus
              disabled={submitting}
              className="input-base"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
            <button
              type="button"
              role="checkbox"
              aria-checked={deductFromBudget}
              disabled={submitting}
              onClick={() => setDeductFromBudget((prev) => !prev)}
              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                deductFromBudget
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
                  ? `Se descontarán ${formatCurrency(Math.round(numericAmount))} del saldo en caja.`
                  : 'Solo avanzará el contador de cuotas sin afectar el saldo.'}
              </p>
            </div>
          </label>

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
                  Registrando...
                </>
              ) : (
                'Confirmar cuota'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
