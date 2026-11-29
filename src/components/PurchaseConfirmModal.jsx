import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  FileText,
  Loader2,
  Paperclip,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { addMonthsToTodayISO, formatCurrency } from '../utils/formatters';

const PAYER_OPTIONS = ['Dylan', 'Anny', 'Conjunto'];
const POCKET_PAYERS = ['Dylan', 'Anny'];
const QUICK_INSTALLMENTS = [2, 3, 6, 12];
const WARRANTY_PRESETS = [
  { label: '6 meses', months: 6 },
  { label: '1 año', months: 12 },
  { label: '2 años', months: 24 },
];

export default function PurchaseConfirmModal({ item, onClose, onConfirm }) {
  const { profile } = useAuth();
  const defaultCurrentPerson = profile?.name === 'Anny' ? 'Anny' : 'Dylan';

  const [actualPrice, setActualPrice] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('contado');
  const [installments, setInstallments] = useState('3');
  const [payer, setPayer] = useState('Conjunto');
  const [deductFromBudget, setDeductFromBudget] = useState(true);
  const [paidOutOfPocketBy, setPaidOutOfPocketBy] =
    useState(defaultCurrentPerson);

  // Bóveda opcional (Factura + Garantía)
  const [showVaultSection, setShowVaultSection] = useState(false);
  const [receiptFile, setReceiptFile] = useState(null);
  const [warrantyDate, setWarrantyDate] = useState('');
  const fileInputRef = useRef(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (item) {
      setActualPrice(
        item.budget !== null && item.budget !== undefined
          ? String(item.budget)
          : ''
      );
      setPaymentMethod('contado');
      setInstallments('3');
      setPayer('Conjunto');
      setDeductFromBudget(true);
      setPaidOutOfPocketBy(defaultCurrentPerson);
      setShowVaultSection(false);
      setReceiptFile(null);
      setWarrantyDate('');
      setErrorMessage('');
      setSubmitting(false);
    }
  }, [item, defaultCurrentPerson]);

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

  const numericPrice = Number(actualPrice);
  const isValidPrice =
    actualPrice !== '' && Number.isFinite(numericPrice) && numericPrice >= 0;
  const difference = isValidPrice ? numericPrice - Number(item.budget || 0) : 0;

  const numericInstallments = Math.round(Number(installments));
  const isValidInstallments =
    Number.isFinite(numericInstallments) &&
    numericInstallments >= 2 &&
    numericInstallments <= 48;

  const installmentAmount =
    isValidPrice && paymentMethod === 'credito' && isValidInstallments
      ? Math.round(numericPrice / numericInstallments)
      : null;

  const deductionPreview =
    paymentMethod === 'credito'
      ? installmentAmount
      : isValidPrice
        ? Math.round(numericPrice)
        : null;

  function handleFileChange(event) {
    const chosen = event.target.files?.[0] || null;
    if (!chosen) return;

    if (chosen.size > 5 * 1024 * 1024) {
      setErrorMessage('La factura no debe superar 5 MB.');
      event.target.value = '';
      return;
    }

    setErrorMessage('');
    setReceiptFile(chosen);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!isValidPrice) {
      setErrorMessage('Ingresa el precio real pagado.');
      return;
    }

    if (paymentMethod === 'credito' && !isValidInstallments) {
      setErrorMessage('El número de cuotas debe estar entre 2 y 48.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    const { error } = await onConfirm(item, {
      actualPrice: Math.round(numericPrice),
      paymentMethod,
      installments: paymentMethod === 'credito' ? numericInstallments : null,
      payer,
      deductFromBudget,
      paidOutOfPocketBy:
        payer === 'Conjunto' && !deductFromBudget ? paidOutOfPocketBy : null,
      receiptFile,
      warrantyExpiresAt: warrantyDate || null,
    });

    if (error) {
      setErrorMessage(error.message || 'No se pudo registrar la compra.');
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
        aria-labelledby="purchase-confirm-title"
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
                id="purchase-confirm-title"
                className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
              >
                Confirmar compra
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Registra el pago, encargado y soporte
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
            <p className="truncate text-sm font-medium text-[var(--text-primary)]">
              {item.name}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Presupuesto estimado:{' '}
              <span className="font-semibold text-[var(--text-primary)]">
                {formatCurrency(item.budget)}
              </span>
            </p>
          </div>

          {/* 1. Precio real de compra */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="actual-price"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Precio real de compra
              </label>
              {isValidPrice && (
                <span className="text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                  {formatCurrency(numericPrice)}
                </span>
              )}
            </div>

            <input
              id="actual-price"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={actualPrice}
              onChange={(e) => {
                setActualPrice(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              autoFocus
              disabled={submitting}
              className="input-base"
            />

            {isValidPrice && difference !== 0 && (
              <p
                className={`text-[11px] font-medium ${
                  difference < 0
                    ? 'text-[var(--income-text)]'
                    : 'text-[var(--accent-text)]'
                }`}
              >
                {difference < 0
                  ? `Ahorro de ${formatCurrency(Math.abs(difference))} respecto al estimado`
                  : `${formatCurrency(difference)} por encima del estimado`}
              </p>
            )}
          </div>

          {/* 2. Forma de pago (Contado | Crédito) */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[var(--text-secondary)]">
              Forma de pago
            </span>
            <div className="grid grid-cols-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setPaymentMethod('contado');
                  if (errorMessage) setErrorMessage('');
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  paymentMethod === 'contado'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-subtle'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Banknote className="h-3.5 w-3.5" strokeWidth={1.9} />
                Contado
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setPaymentMethod('credito');
                  if (errorMessage) setErrorMessage('');
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  paymentMethod === 'credito'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-subtle'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <CreditCard className="h-3.5 w-3.5" strokeWidth={1.9} />
                Crédito
              </button>
            </div>
          </div>

          {/* 3. Número de cuotas (condicional) */}
          {paymentMethod === 'credito' && (
            <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--accent-soft)] p-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="purchase-installments"
                  className="text-xs font-medium text-[var(--accent-text)]"
                >
                  Número de cuotas (2–48)
                </label>

                <div className="flex items-center gap-1">
                  {QUICK_INSTALLMENTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={submitting}
                      onClick={() => setInstallments(String(preset))}
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition ${
                        Number(installments) === preset
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                          : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <input
                id="purchase-installments"
                type="number"
                inputMode="numeric"
                min="2"
                max="48"
                step="1"
                value={installments}
                onChange={(e) => {
                  setInstallments(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                disabled={submitting}
                className="input-base py-2 text-xs"
              />

              {installmentAmount !== null && (
                <p className="text-[11px] font-medium text-[var(--accent-text)]">
                  Cuota mensual estimada:{' '}
                  <strong className="font-semibold tabular-nums">
                    {formatCurrency(installmentAmount)}
                  </strong>{' '}
                  × {numericInstallments} cuotas
                </p>
              )}
            </div>
          )}

          {/* 4. Encargado */}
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
                    disabled={submitting}
                    onClick={() => setPayer(option)}
                    className={`rounded-full border px-2.5 py-2 text-xs font-medium transition ${
                      isSelected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'liquid-glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Sección colapsable: Factura y garantía (opcional) */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 p-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowVaultSection((prev) => !prev)}
              className="flex w-full items-center justify-between text-left text-xs font-medium text-[var(--text-primary)]"
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="h-4 w-4 text-[var(--accent-primary)]"
                  strokeWidth={1.9}
                />
                Factura y garantía{' '}
                <span className="font-normal text-[var(--text-secondary)]">
                  (opcional)
                </span>
              </span>
              {showVaultSection ? (
                <ChevronUp className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              )}
            </button>

            {showVaultSection && (
              <div className="mt-3 space-y-3 border-t border-[var(--border-subtle)] pt-3">
                {/* Selector de factura */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
                    Comprobante o factura (imagen o PDF, máx. 5 MB)
                  </span>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleFileChange}
                    disabled={submitting}
                    className="hidden"
                  />

                  {receiptFile ? (
                    <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs">
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <FileText
                          className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                          strokeWidth={1.9}
                        />
                        <span className="truncate font-medium text-[var(--text-primary)]">
                          {receiptFile.name}
                        </span>
                      </span>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          setReceiptFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        aria-label="Quitar archivo"
                        className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => fileInputRef.current?.click()}
                      className="liquid-glass-pill inline-flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
                    >
                      <Paperclip className="h-3.5 w-3.5" strokeWidth={1.9} />
                      Tomar foto o elegir PDF
                    </button>
                  )}
                </div>

                {/* Vencimiento de garantía + pills rápidos */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="purchase-warranty-date"
                      className="text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      Vencimiento de garantía
                    </label>
                    {warrantyDate && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => setWarrantyDate('')}
                        className="text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        Limpiar
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
                    {WARRANTY_PRESETS.map((preset) => (
                      <button
                        key={preset.months}
                        type="button"
                        disabled={submitting}
                        onClick={() =>
                          setWarrantyDate(addMonthsToTodayISO(preset.months))
                        }
                        className="liquid-glass-pill px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
                      >
                        +{preset.label}
                      </button>
                    ))}
                  </div>

                  <input
                    id="purchase-warranty-date"
                    type="date"
                    value={warrantyDate}
                    onChange={(e) => setWarrantyDate(e.target.value)}
                    disabled={submitting}
                    className="input-base py-2 text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 6. Descontar del presupuesto general */}
          <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 p-3">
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
                {!deductFromBudget
                  ? 'No se descontará del saldo general en caja.'
                  : deductionPreview !== null
                    ? paymentMethod === 'credito'
                      ? `Descontará la 1ra cuota (${formatCurrency(deductionPreview)}) del saldo.`
                      : `Descontará ${formatCurrency(deductionPreview)} del saldo disponible.`
                    : 'Se descontará automáticamente al confirmar.'}
              </p>
            </div>
          </label>

          {/* Selector automático de bolsillo personal si es Conjunto y NO descuenta de caja */}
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
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                        isSelected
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
                Se registrará automáticamente en el cuadre de cuentas
                {isValidPrice ? ` (${formatCurrency(Math.round(numericPrice))})` : ''}.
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
                  Confirmando...
                </>
              ) : (
                'Confirmar compra'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
