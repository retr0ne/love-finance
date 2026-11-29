import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Scale,
  SlidersHorizontal,
  Wallet,
  X,
} from 'lucide-react';
import { calculateSplitShare } from '../hooks/useHouseholdSettings';
import { formatCurrency } from '../utils/formatters';

const MODE_OPTIONS = [
  { id: 'equal', label: '50 / 50', icon: Scale },
  { id: 'proportional', label: 'Ingresos', icon: Wallet },
  { id: 'custom', label: 'Manual', icon: SlidersHorizontal },
];

const SAMPLE_EXPENSE = 1000000;

export default function SplitSettingsModal({
  isOpen,
  settings,
  onClose,
  onSave,
}) {
  const [splitMode, setSplitMode] = useState('equal');
  const [dylanIncome, setDylanIncome] = useState('');
  const [annyIncome, setAnnyIncome] = useState('');
  const [customDylanPct, setCustomDylanPct] = useState(50);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen || !settings) return;

    setSplitMode(settings.split_mode || 'equal');
    setDylanIncome(
      settings.dylan_income > 0 ? String(settings.dylan_income) : ''
    );
    setAnnyIncome(settings.anny_income > 0 ? String(settings.anny_income) : '');
    setCustomDylanPct(
      Number.isFinite(Number(settings.dylan_percentage))
        ? Math.round(Number(settings.dylan_percentage))
        : 50
    );
    setErrorMessage('');
    setSubmitting(false);
  }, [isOpen, settings]);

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

  const computedPercentages = useMemo(() => {
    if (splitMode === 'equal') {
      return { dylanPct: 50, annyPct: 50 };
    }

    if (splitMode === 'proportional') {
      const dInc = Math.max(0, Number(dylanIncome) || 0);
      const aInc = Math.max(0, Number(annyIncome) || 0);
      const total = dInc + aInc;
      if (total <= 0) {
        return { dylanPct: 50, annyPct: 50 };
      }
      const dPct = Math.round((dInc / total) * 100);
      return { dylanPct: dPct, annyPct: 100 - dPct };
    }

    const dPct = Math.min(100, Math.max(0, Math.round(Number(customDylanPct) || 0)));
    return { dylanPct: dPct, annyPct: 100 - dPct };
  }, [splitMode, dylanIncome, annyIncome, customDylanPct]);

  if (!isOpen) return null;

  const { dylanPct, annyPct } = computedPercentages;
  const previewShares = calculateSplitShare(SAMPLE_EXPENSE, dylanPct);

  const numericDylanIncome = Number(dylanIncome) || 0;
  const numericAnnyIncome = Number(annyIncome) || 0;

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      splitMode === 'proportional' &&
      numericDylanIncome + numericAnnyIncome <= 0
    ) {
      setErrorMessage(
        'Ingresa los ingresos mensuales de Dylan y Anny para calcular la proporción.'
      );
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    const { error } = await onSave({
      split_mode: splitMode,
      dylan_income: numericDylanIncome,
      anny_income: numericAnnyIncome,
      dylan_percentage: dylanPct,
      anny_percentage: annyPct,
    });

    if (error) {
      setErrorMessage(
        error.message || 'No se pudo guardar la regla de reparto.'
      );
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
        aria-labelledby="split-settings-title"
        className="modal-panel-glass max-h-[90dvh] w-full max-w-sm overflow-y-auto p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2
              id="split-settings-title"
              className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
            >
              Regla de reparto en conjunto
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Define cómo se dividen los gastos compartidos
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
          {/* Segmented control de 3 modos */}
          <div className="grid grid-cols-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
            {MODE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isActive = splitMode === opt.id;

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setSplitMode(opt.id);
                    if (errorMessage) setErrorMessage('');
                  }}
                  className={`inline-flex items-center justify-center gap-1 rounded-full px-2 py-1.5 text-xs font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-subtle'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Controles según el modo elegido */}
          {splitMode === 'equal' && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 text-xs text-[var(--text-secondary)]">
              Los gastos marcados como{' '}
              <strong className="text-[var(--text-primary)]">Conjunto</strong>{' '}
              se dividirán en partes iguales (50% Dylan y 50% Anny).
            </div>
          )}

          {splitMode === 'proportional' && (
            <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="split-dylan-income"
                    className="font-medium text-[var(--text-secondary)]"
                  >
                    Ingreso mensual de Dylan
                  </label>
                  {numericDylanIncome > 0 && (
                    <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                      {formatCurrency(numericDylanIncome)}
                    </span>
                  )}
                </div>
                <input
                  id="split-dylan-income"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  placeholder="Ej. 3600000"
                  value={dylanIncome}
                  onChange={(e) => {
                    setDylanIncome(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  disabled={submitting}
                  className="input-base py-2 text-xs"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="split-anny-income"
                    className="font-medium text-[var(--text-secondary)]"
                  >
                    Ingreso mensual de Anny
                  </label>
                  {numericAnnyIncome > 0 && (
                    <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                      {formatCurrency(numericAnnyIncome)}
                    </span>
                  )}
                </div>
                <input
                  id="split-anny-income"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  placeholder="Ej. 2400000"
                  value={annyIncome}
                  onChange={(e) => {
                    setAnnyIncome(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  disabled={submitting}
                  className="input-base py-2 text-xs"
                />
              </div>
            </div>
          )}

          {splitMode === 'custom' && (
            <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
              <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                <span className="text-[var(--text-primary)]">
                  Dylan: {dylanPct}%
                </span>
                <span className="text-[var(--text-primary)]">
                  Anny: {annyPct}%
                </span>
              </div>

              <input
                type="range"
                min="0"
                max="100"
                step="1"
                aria-label="Porcentaje de aporte de Dylan"
                value={dylanPct}
                onChange={(e) => setCustomDylanPct(Number(e.target.value))}
                disabled={submitting}
                style={{ accentColor: 'var(--accent-primary)' }}
                className="h-2 w-full cursor-pointer rounded-full"
              />
            </div>
          )}

          {/* Barra visual + Vista previa práctica en tiempo real */}
          <div className="space-y-2.5 rounded-2xl border border-[var(--glass-border)] bg-[var(--accent-soft)] p-3.5 shadow-[inset_0_1px_0_var(--glass-highlight)]">
            <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: 'var(--bar-dylan)' }}
                  className="h-2.5 w-2.5 rounded-full"
                />
                Dylan {dylanPct}%
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
                Anny {annyPct}%
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: 'var(--bar-anny)' }}
                  className="h-2.5 w-2.5 rounded-full"
                />
              </span>
            </div>

            <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--bg-card)]">
              {dylanPct > 0 && (
                <div
                  style={{
                    width: `${dylanPct}%`,
                    backgroundColor: 'var(--bar-dylan)',
                  }}
                  className="h-full transition-all duration-200"
                />
              )}
              {annyPct > 0 && (
                <div
                  style={{
                    width: `${annyPct}%`,
                    backgroundColor: 'var(--bar-anny)',
                  }}
                  className="h-full transition-all duration-200"
                />
              )}
            </div>

            <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
              En un gasto conjunto de{' '}
              <strong className="font-semibold tabular-nums text-[var(--text-primary)]">
                {formatCurrency(SAMPLE_EXPENSE)}
              </strong>
              : Dylan aporta{' '}
              <strong className="font-semibold tabular-nums text-[var(--text-primary)]">
                {formatCurrency(previewShares.dylanShare)}
              </strong>{' '}
              y Anny{' '}
              <strong className="font-semibold tabular-nums text-[var(--text-primary)]">
                {formatCurrency(previewShares.annyShare)}
              </strong>
              .
            </p>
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
                'Guardar regla'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
