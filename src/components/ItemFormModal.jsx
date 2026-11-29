import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import { CRITICALITY_TOKENS } from './ItemCard';

const CRITICALITIES = ['Urgente', 'Necesario', 'Deseable', 'Lujo'];

export default function ItemFormModal({
  isOpen,
  initialItem = null,
  categories = [],
  defaultCategoryId = null,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(initialItem);

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [budget, setBudget] = useState('');
  const [criticality, setCriticality] = useState('Necesario');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (initialItem) {
      setName(initialItem.name || '');
      setCategoryId(
        initialItem.category_id
          ? String(initialItem.category_id)
          : categories[0]?.id
            ? String(categories[0].id)
            : ''
      );
      setBudget(
        initialItem.budget !== null && initialItem.budget !== undefined
          ? String(initialItem.budget)
          : ''
      );
      setCriticality(initialItem.criticality || 'Necesario');
    } else {
      setName('');
      const preferredCategory =
        defaultCategoryId && defaultCategoryId !== 'Todas'
          ? String(defaultCategoryId)
          : categories[0]?.id
            ? String(categories[0].id)
            : '';
      setCategoryId(preferredCategory);
      setBudget('');
      setCriticality('Necesario');
    }

    setErrorMessage('');
    setSubmitting(false);
  }, [isOpen, initialItem, categories, defaultCategoryId]);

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

  const numericBudget = Number(budget);
  const showBudgetPreview =
    budget !== '' && Number.isFinite(numericBudget) && numericBudget >= 0;

  async function handleSubmit(event) {
    event.preventDefault();

    if (!name.trim()) {
      setErrorMessage('Ingresa el nombre del objeto.');
      return;
    }

    if (budget === '' || !Number.isFinite(numericBudget) || numericBudget < 0) {
      setErrorMessage('Ingresa un presupuesto estimado válido.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    const { error } = await onSave({
      name: name.trim(),
      category_id: categoryId ? Number(categoryId) : null,
      budget: numericBudget,
      criticality,
    });

    if (error) {
      setErrorMessage(error.message || 'No se pudo guardar el objeto.');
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
        aria-labelledby="item-form-title"
        className="modal-panel-glass max-h-[90dvh] w-full max-w-sm overflow-y-auto p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2
              id="item-form-title"
              className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
            >
              {isEditing ? 'Editar objeto' : 'Nuevo objeto'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {isEditing
                ? 'Actualiza los datos del artículo'
                : 'Agrega un artículo a la lista del hogar'}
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
            <label
              htmlFor="item-name"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Nombre del objeto
            </label>
            <input
              id="item-name"
              type="text"
              maxLength={120}
              placeholder="Ej. Aspiradora inalámbrica"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              autoFocus
              disabled={submitting}
              className="input-base"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="item-category"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Categoría
            </label>
            <select
              id="item-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled={submitting}
              className="input-base"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.emoji} {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="item-budget"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Presupuesto estimado
              </label>
              {showBudgetPreview && (
                <span className="text-xs font-semibold text-[var(--accent-text)]">
                  {formatCurrency(numericBudget)}
                </span>
              )}
            </div>
            <input
              id="item-budget"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              placeholder="Ej. 350000"
              value={budget}
              onChange={(e) => {
                setBudget(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              disabled={submitting}
              className="input-base"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[var(--text-secondary)]">
              Criticidad
            </span>
            <div className="grid grid-cols-2 gap-2">
              {CRITICALITIES.map((level) => {
                const isSelected = criticality === level;
                const token = CRITICALITY_TOKENS[level];
                return (
                  <button
                    key={level}
                    type="button"
                    disabled={submitting}
                    onClick={() => setCriticality(level)}
                    style={
                      isSelected
                        ? {
                            backgroundColor: token.bg,
                            borderColor: token.border,
                            color: token.text,
                          }
                        : undefined
                    }
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      isSelected
                        ? ''
                        : 'border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: token.dot }}
                      className="h-1.5 w-1.5 rounded-full"
                    />
                    {level}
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
              ) : isEditing ? (
                'Guardar'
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
