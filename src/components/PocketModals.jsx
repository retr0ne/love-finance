import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

const EMOJI_PRESETS = ['🏦', '🛟', '✈️', '🔧', '🏠', '🎓', '🐾', '🎁'];

export function PocketFormModal({
  isOpen,
  initialPocket = null,
  onClose,
  onSave,
  onDelete,
}) {
  const isEditing = Boolean(initialPocket);

  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🏦');
  const [targetAmount, setTargetAmount] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (initialPocket) {
      setName(initialPocket.name || '');
      setEmoji(initialPocket.emoji || '🏦');
      setTargetAmount(
        initialPocket.target_amount !== null &&
          initialPocket.target_amount !== undefined
          ? String(initialPocket.target_amount)
          : ''
      );
    } else {
      setName('');
      setEmoji('🏦');
      setTargetAmount('');
    }

    setConfirmingDelete(false);
    setSubmitting(false);
    setDeleting(false);
    setErrorMessage('');
  }, [isOpen, initialPocket]);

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

  const numericTarget = Number(targetAmount);
  const showTargetPreview =
    targetAmount !== '' && Number.isFinite(numericTarget) && numericTarget > 0;

  async function handleSubmit(event) {
    event.preventDefault();

    if (!name.trim()) {
      setErrorMessage('Ingresa el nombre del bolsillo.');
      return;
    }

    if (targetAmount !== '' && (!Number.isFinite(numericTarget) || numericTarget <= 0)) {
      setErrorMessage('La meta opcional debe ser mayor a cero.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    const { error } = await onSave({
      name: name.trim(),
      emoji: emoji || '🏦',
      target_amount: targetAmount !== '' ? Math.round(numericTarget) : null,
    });

    if (error) {
      setErrorMessage(error.message || 'No se pudo guardar el bolsillo.');
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    onClose();
  }

  async function handleConfirmDelete() {
    if (!initialPocket || !onDelete) return;
    setDeleting(true);
    setErrorMessage('');
    const { error } = await onDelete(initialPocket.id);
    if (error) {
      setErrorMessage(error.message || 'No se pudo eliminar el bolsillo.');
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
        aria-labelledby="pocket-form-title"
        className="modal-panel-glass max-h-[90dvh] w-full max-w-sm overflow-y-auto p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2
              id="pocket-form-title"
              className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
            >
              {isEditing ? 'Editar bolsillo' : 'Nuevo bolsillo de ahorro'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Protege dinero dentro del saldo general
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
            <span className="block text-xs font-medium text-[var(--text-secondary)]">
              Ícono del bolsillo
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {EMOJI_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={submitting || deleting}
                  onClick={() => setEmoji(preset)}
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-base transition ${
                    emoji === preset
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-sm'
                      : 'liquid-glass-pill'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="pocket-name"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Nombre
            </label>
            <input
              id="pocket-name"
              type="text"
              maxLength={60}
              placeholder="Ej. Fondo de emergencias, Viaje..."
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              autoFocus
              disabled={submitting || deleting}
              className="input-base"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="pocket-target"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Meta de ahorro <span className="opacity-70">(opcional)</span>
              </label>
              {showTargetPreview && (
                <span className="text-xs font-semibold tabular-nums text-[var(--accent-text)]">
                  {formatCurrency(numericTarget)}
                </span>
              )}
            </div>
            <input
              id="pocket-target"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              placeholder="Ej. 1000000"
              value={targetAmount}
              onChange={(e) => {
                setTargetAmount(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              disabled={submitting || deleting}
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

          {isEditing && onDelete && (
            <div className="border-t border-[var(--border-subtle)] pt-3">
              {confirmingDelete ? (
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--error-border)] bg-[var(--error-bg)] px-3 py-2">
                  <span className="text-xs font-medium text-[var(--error-text)]">
                    ¿Eliminar bolsillo y liberar su saldo?
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmingDelete(false)}
                      className="liquid-glass-pill px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                    >
                      No
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleConfirmDelete}
                      className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      {deleting && (
                        <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2} />
                      )}
                      Eliminar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-[var(--error-text)] transition hover:bg-[var(--error-bg)]"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                  Eliminar bolsillo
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

export function PocketAdjustModal({
  target,
  freeBalance = 0,
  onClose,
  onConfirm,
}) {
  // target = { pocket, mode: 'deposit' | 'withdraw' }
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (target) {
      setAmount('');
      setErrorMessage('');
      setSubmitting(false);
    }
  }, [target]);

  useEffect(() => {
    if (!target) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [target, submitting, onClose]);

  if (!target?.pocket) return null;

  const { pocket, mode } = target;
  const isDeposit = mode === 'deposit';
  const currentSaved = Number(pocket.current_amount) || 0;
  const maxAllowed = isDeposit
    ? Math.max(0, Math.round(freeBalance))
    : Math.max(0, Math.round(currentSaved));

  const numericAmount = Number(amount);
  const hasValidAmount =
    amount !== '' && Number.isFinite(numericAmount) && numericAmount > 0;

  async function handleSubmit(event) {
    event.preventDefault();

    if (!hasValidAmount) {
      setErrorMessage('Ingresa un monto mayor a cero.');
      return;
    }

    const rounded = Math.round(numericAmount);
    if (rounded > maxAllowed) {
      setErrorMessage(
        isDeposit
          ? `Máximo disponible en saldo libre: ${formatCurrency(maxAllowed)}.`
          : `Este bolsillo solo tiene ${formatCurrency(maxAllowed)} reservados.`
      );
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    const delta = isDeposit ? rounded : -rounded;
    const { error } = await onConfirm(pocket, delta);

    if (error) {
      setErrorMessage(error.message || 'No se pudo actualizar el bolsillo.');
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
        aria-labelledby="pocket-adjust-title"
        className="modal-panel-glass max-h-[90dvh] w-full max-w-sm overflow-y-auto p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            {isDeposit ? (
              <ArrowDownToLine
                className="h-5 w-5 text-[var(--accent-primary)]"
                strokeWidth={1.9}
              />
            ) : (
              <ArrowUpFromLine
                className="h-5 w-5 text-[var(--accent-primary)]"
                strokeWidth={1.9}
              />
            )}
            <div>
              <h2
                id="pocket-adjust-title"
                className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
              >
                {isDeposit ? 'Reservar en bolsillo' : 'Liberar dinero'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {pocket.emoji} {pocket.name}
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
          <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs">
            <div>
              <p className="text-[var(--text-secondary)]">
                {isDeposit ? 'Saldo libre disponible' : 'Reservado actualmente'}
              </p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-[var(--text-primary)]">
                {formatCurrency(maxAllowed)}
              </p>
            </div>

            {maxAllowed > 0 && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setAmount(String(maxAllowed));
                  if (errorMessage) setErrorMessage('');
                }}
                className="liquid-glass-pill px-3 py-1 text-[11px] font-semibold text-[var(--accent-text)]"
              >
                Usar máx.
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="pocket-adjust-amount"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Monto a {isDeposit ? 'reservar' : 'liberar'}
              </label>
              {hasValidAmount && (
                <span className="text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                  {formatCurrency(numericAmount)}
                </span>
              )}
            </div>

            <input
              id="pocket-adjust-amount"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              placeholder="Ej. 100000"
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
              disabled={submitting || maxAllowed === 0}
              className="btn-primary flex-1"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
                  Guardando...
                </>
              ) : isDeposit ? (
                'Reservar'
              ) : (
                'Liberar'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
