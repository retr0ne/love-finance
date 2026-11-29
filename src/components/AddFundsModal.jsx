import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function AddFundsModal({ isOpen, onClose, onSave }) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setAmount('');
      setNote('');
      setErrorMessage('');
      setSubmitting(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const numericAmount = Number(amount);
  const hasValidPreview = Number.isFinite(numericAmount) && numericAmount > 0;

  async function handleSubmit(event) {
    event.preventDefault();

    if (!hasValidPreview) {
      setErrorMessage('Ingresa un monto mayor a cero.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    const { error } = await onSave(numericAmount, note);

    if (error) {
      setErrorMessage(error.message || 'No se pudo guardar el aporte.');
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
        aria-labelledby="add-funds-title"
        className="modal-panel-glass max-h-[90dvh] w-full max-w-sm overflow-y-auto p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2
              id="add-funds-title"
              className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
            >
              Aportar fondos
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Suma dinero al presupuesto compartido
            </p>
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
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="funds-amount"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Monto
              </label>
              {hasValidPreview && (
                <span className="text-xs font-semibold text-[var(--income-text)]">
                  {formatCurrency(numericAmount)}
                </span>
              )}
            </div>

            <input
              id="funds-amount"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              placeholder="Ej. 150000"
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

          <div className="space-y-1.5">
            <label
              htmlFor="funds-note"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Nota <span className="font-normal opacity-75">(opcional)</span>
            </label>
            <input
              id="funds-note"
              type="text"
              maxLength={100}
              placeholder="Ej. Aporte quincena"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={submitting}
              className="input-base"
            />
          </div>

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
                'Guardar'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
