import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  PiggyBank,
  Sparkles,
} from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import { CriticalityBadge } from './ItemCard';

export default function RecommendationsCard({
  availableBalance = 0,
  hasProtectedCommitments = false,
  pendingCount = 0,
  recommendedCombo = [],
  comboTotal = 0,
  remainingAfterCombo = 0,
  allAffordable = [],
  nextTargetItem = null,
  amountNeededForTarget = 0,
  onOpenDetail,
  onTogglePurchase,
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (pendingCount === 0) {
    return null;
  }

  const hasCombo = recommendedCombo.length > 0;
  const comboIds = new Set(recommendedCombo.map((item) => item.id));
  const extraAffordable = allAffordable.filter((item) => !comboIds.has(item.id));

  return (
    <section
      style={
        hasCombo
          ? {
              borderColor:
                'color-mix(in srgb, var(--accent-primary) 26%, var(--glass-border))',
            }
          : undefined
      }
      className="liquid-glass p-4"
    >
      {/* Encabezado / Resumen */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl border border-[var(--glass-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)] shadow-[inset_0_1px_0_var(--glass-highlight)]">
            {hasCombo ? (
              <Sparkles className="h-4 w-4" strokeWidth={1.9} />
            ) : (
              <PiggyBank className="h-4 w-4" strokeWidth={1.9} />
            )}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2
                className={`text-xs font-semibold uppercase tracking-wider ${
                  hasCombo
                    ? 'text-[var(--accent-text)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {hasCombo ? 'Combo recomendado' : 'Próxima meta de ahorro'}
              </h2>
              {hasCombo && (
                <span className="rounded-full border border-[var(--glass-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--accent-text)]">
                  {formatCurrency(comboTotal)}
                </span>
              )}
            </div>

            {hasCombo ? (
              <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                Con tus{' '}
                <span className="font-semibold">
                  {formatCurrency(availableBalance)} libres
                </span>{' '}
                {hasProtectedCommitments && (
                  <span className="text-[var(--text-secondary)]">
                    (después de pagos del mes y bolsillos){' '}
                  </span>
                )}
                puedes cubrir{' '}
                <span className="font-semibold text-[var(--accent-text)]">
                  {recommendedCombo.length}{' '}
                  {recommendedCombo.length === 1 ? 'prioridad' : 'prioridades'}
                </span>{' '}
                {remainingAfterCombo > 0 ? (
                  <>
                    y te sobrarían{' '}
                    <span className="font-semibold">
                      {formatCurrency(remainingAfterCombo)}
                    </span>
                    .
                  </>
                ) : (
                  'aprovechando el saldo libre exacto.'
                )}
              </p>
            ) : nextTargetItem ? (
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                La prioridad más cercana es{' '}
                <button
                  type="button"
                  onClick={() => onOpenDetail(nextTargetItem)}
                  className="font-semibold text-[var(--text-primary)] underline decoration-[var(--accent-primary)] underline-offset-2"
                >
                  {nextTargetItem.name}
                </button>{' '}
                ({formatCurrency(nextTargetItem.budget)}). Con tu saldo libre
                actual te faltan{' '}
                <span className="font-semibold text-[var(--accent-text)]">
                  {formatCurrency(amountNeededForTarget)}
                </span>
                .
              </p>
            ) : null}
          </div>
        </div>

        {(hasCombo || nextTargetItem) && (
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            aria-label={
              isExpanded
                ? 'Colapsar recomendaciones'
                : 'Expandir recomendaciones'
            }
            className="liquid-glass-pill inline-flex h-8 shrink-0 items-center gap-1 px-3 text-xs font-medium text-[var(--text-primary)]"
          >
            <span className="hidden sm:inline">
              {isExpanded ? 'Ocultar' : 'Ver'}
            </span>
            {isExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.8} />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.8} />
            )}
          </button>
        )}
      </div>

      {/* Lista expandida */}
      {isExpanded && (
        <div className="mt-3.5 space-y-3 border-t border-[var(--border-subtle)] pt-3.5">
          {hasCombo ? (
            <>
              <ul className="space-y-2">
                {recommendedCombo.map((item) => {
                  const emoji = item.categories?.emoji || '📦';

                  return (
                    <li
                      key={item.id}
                      onClick={() => onOpenDetail(item)}
                      className="liquid-glass-dense flex cursor-pointer items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5 hover:border-[var(--accent-primary)]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onTogglePurchase(item);
                          }}
                          title={`Marcar ${item.name} como comprado`}
                          aria-label={`Marcar ${item.name} como comprado`}
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-[var(--text-secondary)]/45 bg-[var(--bg-input)] text-transparent transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                        >
                          <Check className="h-3 w-3" strokeWidth={2.5} />
                        </button>

                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                            <span aria-hidden="true" className="mr-1">
                              {emoji}
                            </span>
                            {item.name}
                          </p>
                          {item.criticality && (
                            <CriticalityBadge level={item.criticality} />
                          )}
                        </div>
                      </div>

                      <span className="shrink-0 text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                        {formatCurrency(item.budget)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              {extraAffordable.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] font-medium text-[var(--accent-text)] opacity-90">
                    También te alcanza individualmente para ({extraAffordable.length}):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {extraAffordable.map((alt) => (
                      <button
                        key={alt.id}
                        type="button"
                        onClick={() => onOpenDetail(alt)}
                        className="liquid-glass-pill inline-flex max-w-full items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
                      >
                        <span className="truncate">{alt.name}</span>
                        <span className="shrink-0 text-[var(--text-secondary)]">
                          · {formatCurrency(alt.budget)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : nextTargetItem ? (
            <div
              onClick={() => onOpenDetail(nextTargetItem)}
              className="liquid-glass-dense flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-2.5 hover:border-[var(--accent-primary)]"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                  {nextTargetItem.categories?.emoji || '📦'}{' '}
                  {nextTargetItem.name}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                  Prioridad: {nextTargetItem.criticality || 'Necesario'} ·
                  Estimado {formatCurrency(nextTargetItem.budget)}
                </p>
              </div>
              <span className="liquid-glass-pill shrink-0 px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]">
                Ver detalle
              </span>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
