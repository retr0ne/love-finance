import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Loader2,
  Repeat,
  Trash2,
  X,
} from 'lucide-react';
import { PAYMENT_CATEGORIES } from '../hooks/usePayments';
import { formatCurrency } from '../utils/formatters';

const PAYER_OPTIONS = ['Dylan', 'Anny', 'Conjunto'];

export default function PaymentFormModal({
  isOpen,
  initialPayment = null,
  defaultPeriod = '',
  defaultDay = null,
  onClose,
  onSave,
  onDelete,
}) {
  const isEditing = Boolean(initialPayment);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Vivienda');
  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState('mensual');
  const [dueDay, setDueDay] = useState('5');
  const [dueDate, setDueDate] = useState('');
  const [payer, setPayer] = useState('Conjunto');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    const today = new Date();
    const fallbackPeriod =
      defaultPeriod ||
      `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const fallbackDay = defaultDay || today.getDate();
    const fallbackDateStr = `${fallbackPeriod}-${String(fallbackDay).padStart(
      2,
      '0'
    )}`;

    if (initialPayment) {
      setTitle(initialPayment.title || '');
      setCategory(initialPayment.category || 'Vivienda');
      setAmount(
        initialPayment.amount !== null && initialPayment.amount !== undefined
          ? String(initialPayment.amount)
          : ''
      );
      setFrequency(initialPayment.frequency || 'mensual');
      setDueDay(
        initialPayment.due_day ? String(initialPayment.due_day) : String(fallbackDay)
      );
      setDueDate(initialPayment.due_date || fallbackDateStr);
      setPayer(initialPayment.payer || 'Conjunto');
    } else {
      setTitle('');
      setCategory('Vivienda');
      setAmount('');
      setFrequency('mensual');
      setDueDay(String(fallbackDay));
      setDueDate(fallbackDateStr);
      setPayer('Conjunto');
    }

    setConfirmingDelete(false);
    setSubmitting(false);
    setDeleting(false);
    setErrorMessage('');
  }, [isOpen, initialPayment, defaultPeriod, defaultDay]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submitting && !deleting) {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, deleting, onClose]);

  if (!isOpen) return null;

  const numericAmount = Number(amount);
  const showPreview =
    amount !== '' && Number.isFinite(numericAmount) && numericAmount > 0;

  async function handleSubmit(event) {
    event.preventDefault();

    if (!title.trim()) {
      setErrorMessage('Ingresa el nombre del pago.');
      return;
    }

    if (!showPreview) {
      setErrorMessage('Ingresa un monto estimado mayor a cero.');
      return;
    }

    if (frequency === 'mensual') {
      const parsedDay = Math.round(Number(dueDay));
      if (!Number.isFinite(parsedDay) || parsedDay < 1 || parsedDay > 31) {
        setErrorMessage('El día de pago mensual debe estar entre 1 y 31.');
        return;
      }
    } else if (!dueDate) {
      setErrorMessage('Selecciona la fecha del pago único.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    const { error } = await onSave({
      title: title.trim(),
      category,
      amount: Math.round(numericAmount),
      frequency,
      due_day: frequency === 'mensual' ? Math.round(Number(dueDay)) : null,
      due_date: frequency === 'unico' ? dueDate : null,
      payer,
      is_active: initialPayment?.is_active ?? true,
    });

    if (error) {
      setErrorMessage(error.message || 'No se pudo guardar el pago.');
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    onClose();
  }

  async function handleConfirmDelete() {
    if (!initialPayment || !onDelete) return;
    setDeleting(true);
    setErrorMessage('');
    const { error } = await onDelete(initialPayment.id);
    if (error) {
      setErrorMessage(error.message || 'No se pudo eliminar el pago.');
      setDeleting(false);
      return;
    }
    setDeleting(false);
    onClose();
  }

  return (
    <div
      className="modal-backdrop-glass"
      onClick={() => {
        if (!submitting && !deleting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-form-title"
        className="modal-panel-glass max-h-[90dvh] w-full max-w-sm overflow-y-auto p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2
              id="payment-form-title"
              className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
            >
              {isEditing ? 'Editar pago programado' : 'Nuevo pago pendiente'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Pago fijo mensual o compra programada única
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting || deleting}
            aria-label="Cerrar modal"
            className="liquid-glass-pill inline-flex h-8 w-8 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="payment-title"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Concepto
            </label>
            <input
              id="payment-title"
              type="text"
              maxLength={100}
              placeholder="Ej. Arriendo, Factura de luz, Internet..."
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              autoFocus
              disabled={submitting || deleting}
              className="input-base"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="payment-category"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Categoría
              </label>
              <select
                id="payment-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={submitting || deleting}
                className="input-base"
              >
                {PAYMENT_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.emoji} {cat.value}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="payment-amount"
                  className="text-xs font-medium text-[var(--text-secondary)]"
                >
                  Monto est.
                </label>
                {showPreview && (
                  <span className="text-[11px] font-semibold tabular-nums text-[var(--accent-text)]">
                    {formatCurrency(numericAmount)}
                  </span>
                )}
              </div>
              <input
                id="payment-amount"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                placeholder="Ej. 180000"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                disabled={submitting || deleting}
                className="input-base"
              />
            </div>
          </div>

          {/* Frecuencia: Mensual | Único */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[var(--text-secondary)]">
              Frecuencia
            </span>
            <div className="grid grid-cols-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                disabled={submitting || deleting}
                onClick={() => setFrequency('mensual')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  frequency === 'mensual'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-subtle'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Repeat className="h-3.5 w-3.5" strokeWidth={1.8} />
                Mensual fijo
              </button>

              <button
                type="button"
                disabled={submitting || deleting}
                onClick={() => setFrequency('unico')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  frequency === 'unico'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-subtle'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.8} />
                Pago único
              </button>
            </div>
          </div>

          {/* Día del mes vs Fecha específica */}
          {frequency === 'mensual' ? (
            <div className="space-y-1.5">
              <label
                htmlFor="payment-due-day"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Día de vencimiento de cada mes (1–31)
              </label>
              <input
                id="payment-due-day"
                type="number"
                inputMode="numeric"
                min="1"
                max="31"
                step="1"
                value={dueDay}
                onChange={(e) => {
                  setDueDay(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                disabled={submitting || deleting}
                className="input-base"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <label
                htmlFor="payment-due-date"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Fecha programada
              </label>
              <input
                id="payment-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                disabled={submitting || deleting}
                className="input-base"
              />
            </div>
          )}

          {/* Encargado */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[var(--text-secondary)]">
              Encargado del pago
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {PAYER_OPTIONS.map((option) => {
                const isSelected = payer === option;
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={submitting || deleting}
                    onClick={() => setPayer(option)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition ${
                      isSelected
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

          {errorMessage && (
            <div role="alert" className="alert-error">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.8}
              />
              <span>{errorMessage}</span>
            </div>
          )}

          {isEditing && onDelete && (
            <div className="border-t border-[var(--border-subtle)] pt-3">
              {confirmingDelete ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--error-border)] bg-[var(--error-bg)] px-3 py-2">
                  <span className="text-xs font-medium text-[var(--error-text)]">
                    ¿Eliminar este pago?
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmingDelete(false)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                    >
                      No
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleConfirmDelete}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      {deleting && (
                        <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2} />
                      )}
                      Sí, eliminar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[var(--error-text)] transition hover:bg-[var(--error-bg)]"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                  Eliminar pago programado
                </button>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting || deleting}
              className="btn-secondary flex-1"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || deleting}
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
