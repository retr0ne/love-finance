import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  CreditCard,
  FileText,
  Link2,
  Loader2,
  Plus,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { formatCurrency, getWarrantyStatus } from '../utils/formatters';

export const CRITICALITY_TOKENS = {
  Urgente: {
    dot: 'var(--crit-urgent-dot)',
    bg: 'var(--crit-urgent-bg)',
    border: 'var(--crit-urgent-border)',
    text: 'var(--crit-urgent-text)',
  },
  Necesario: {
    dot: 'var(--crit-needed-dot)',
    bg: 'var(--crit-needed-bg)',
    border: 'var(--crit-needed-border)',
    text: 'var(--crit-needed-text)',
  },
  Deseable: {
    dot: 'var(--crit-desirable-dot)',
    bg: 'var(--crit-desirable-bg)',
    border: 'var(--crit-desirable-border)',
    text: 'var(--crit-desirable-text)',
  },
  Lujo: {
    dot: 'var(--crit-luxury-dot)',
    bg: 'var(--crit-luxury-bg)',
    border: 'var(--crit-luxury-border)',
    text: 'var(--crit-luxury-text)',
  },
};

export function CriticalityBadge({ level }) {
  const token = CRITICALITY_TOKENS[level] || CRITICALITY_TOKENS.Necesario;

  return (
    <span
      style={{
        backgroundColor: token.bg,
        borderColor: token.border,
        color: token.text,
      }}
      className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
    >
      <span
        aria-hidden="true"
        style={{ backgroundColor: token.dot }}
        className="h-1.5 w-1.5 shrink-0 rounded-full"
      />
      <span>{level}</span>
    </span>
  );
}

export default function ItemCard({
  item,
  toggling = false,
  onRequestPurchase,
  onRequestPayInstallment,
  onUnmarkPurchase,
  onOpenDetail,
}) {
  const [confirmingUnmark, setConfirmingUnmark] = useState(false);

  const linksCount = item.item_links?.length || 0;
  const categoryName = item.categories?.name || 'Sin categoría';
  const categoryEmoji = item.categories?.emoji || '📦';

  const isCreditPurchase =
    item.is_purchased &&
    item.payment_method === 'credito' &&
    Number(item.installments) > 0;

  const totalInst = Number(item.installments) || 0;
  const paidInst = Math.min(
    totalInst,
    Math.max(0, Number(item.paid_installments) || 0)
  );
  const instProgressPct =
    totalInst > 0 ? Math.round((paidInst / totalInst) * 100) : 0;
  const isCreditFullyPaid = isCreditPurchase && paidInst >= totalInst;
  const warrantyStatus = item.is_purchased
    ? getWarrantyStatus(item.warranty_expires_at)
    : null;
  const hasActiveWarranty =
    warrantyStatus &&
    (warrantyStatus.state === 'valid' || warrantyStatus.state === 'expiring_soon');

  const linksLabel =
    linksCount === 0
      ? 'Enlaces'
      : linksCount === 1
        ? '1 enlace'
        : `${linksCount} enlaces`;

  function handlePrimaryCheckClick(event) {
    event.stopPropagation();
    if (item.is_purchased) {
      setConfirmingUnmark(true);
    } else {
      onRequestPurchase(item);
    }
  }

  async function handleConfirmUnmark(event) {
    event.stopPropagation();
    await onUnmarkPurchase(item);
    setConfirmingUnmark(false);
  }

  return (
    <article
      onClick={() => onOpenDetail(item)}
      className={`liquid-glass-dense card-hover cursor-pointer space-y-2.5 p-4 ${
        item.is_purchased ? 'opacity-95' : ''
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={item.is_purchased}
          aria-label={
            item.is_purchased
              ? `Desmarcar ${item.name} como comprado`
              : `Marcar ${item.name} como comprado`
          }
          disabled={toggling}
          onClick={handlePrimaryCheckClick}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200 active:scale-95 ${
            item.is_purchased
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-sm'
              : 'border-[var(--text-secondary)]/45 bg-[var(--bg-input)] hover:border-[var(--accent-primary)]'
          } disabled:opacity-50`}
        >
          {toggling ? (
            <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2.2} />
          ) : item.is_purchased ? (
            <Check className="h-3 w-3" strokeWidth={2.8} />
          ) : null}
        </button>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3
              className={`truncate text-sm font-semibold ${
                item.is_purchased
                  ? 'text-[var(--text-secondary)] line-through'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {item.name}
            </h3>

            <div className="shrink-0 text-right">
              {item.is_purchased && item.actual_price !== null ? (
                <div>
                  <p className="text-sm font-bold tabular-nums text-[var(--text-secondary)]">
                    {formatCurrency(item.actual_price)}
                  </p>
                  {Number(item.actual_price) !== Number(item.budget) && (
                    <p className="text-[10px] tabular-nums text-[var(--text-secondary)] opacity-75 line-through">
                      Est. {formatCurrency(item.budget)}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
                  {formatCurrency(item.budget)}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]">
              <span aria-hidden="true">{categoryEmoji}</span>
              <span>{categoryName}</span>
            </span>

            {item.criticality && <CriticalityBadge level={item.criticality} />}

            {item.is_purchased && (item.payment_method || item.payer) && (
              <span className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                {item.payment_method === 'credito' && item.installments
                  ? `Crédito ${item.installments}c`
                  : item.payment_method === 'contado'
                    ? 'Contado'
                    : ''}
                {item.payment_method && item.payer ? ' · ' : ''}
                {item.payer || ''}
              </span>
            )}

            {item.is_purchased && item.receipt_path && (
              <span
                title="Factura guardada"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-primary)]"
              >
                <FileText className="h-3 w-3 text-[var(--accent-primary)]" strokeWidth={1.9} />
              </span>
            )}

            {hasActiveWarranty && (
              <span
                title={warrantyStatus.label}
                className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                  warrantyStatus.state === 'expiring_soon'
                    ? 'border border-amber-400/40 bg-amber-500/15 text-amber-600'
                    : 'bg-[var(--income-bg)] text-[var(--income-text)]'
                }`}
              >
                <ShieldCheck className="h-3 w-3" strokeWidth={2} />
              </span>
            )}
          </div>

          {/* Seguimiento de cuotas para compras a crédito */}
          {isCreditPurchase && (
            <div className="space-y-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                {isCreditFullyPaid ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--income-bg)] px-2 py-0.5 font-semibold text-[var(--income-text)]">
                    ✓ Pagado en su totalidad
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
                    <CreditCard
                      className="h-3 w-3 text-[var(--accent-primary)]"
                      strokeWidth={1.9}
                    />
                    Cuota {paidInst} de {totalInst}
                  </span>
                )}

                {!isCreditFullyPaid && onRequestPayInstallment && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRequestPayInstallment(item);
                    }}
                    className="liquid-glass-pill inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-text)]"
                  >
                    <Plus className="h-3 w-3" strokeWidth={2.2} />
                    Pagar cuota
                  </button>
                )}
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--accent-soft)]">
                <div
                  style={{
                    width: `${instProgressPct}%`,
                    backgroundColor: isCreditFullyPaid
                      ? 'var(--income-text)'
                      : 'var(--accent-primary)',
                  }}
                  className="h-full rounded-full transition-all duration-300"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirmación rápida inline al desmarcar compra */}
      {confirmingUnmark ? (
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2"
        >
          <span className="text-[11px] font-medium text-[var(--text-primary)]">
            ¿Revertir esta compra a pendiente?
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={toggling}
              onClick={(e) => {
                e.stopPropagation();
                setConfirmingUnmark(false);
              }}
              className="liquid-glass-pill px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              No
            </button>
            <button
              type="button"
              disabled={toggling}
              onClick={handleConfirmUnmark}
              className="btn-primary px-3 py-1 text-[11px]"
            >
              {toggling && <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2} />}
              Sí, revertir
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetail(item);
            }}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all duration-200 active:scale-[0.97] ${
              linksCount > 0
                ? 'liquid-glass-pill text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Link2 className="h-3 w-3" strokeWidth={1.8} />
            <span>{linksLabel}</span>
          </button>

          {!item.is_purchased ? (
            <button
              type="button"
              disabled={toggling}
              onClick={(e) => {
                e.stopPropagation();
                onRequestPurchase(item);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-text)] shadow-[inset_0_1px_0_var(--glass-highlight)] transition-all duration-200 hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-on-primary)] active:scale-[0.97] disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Marcar comprado</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={toggling}
              onClick={(e) => {
                e.stopPropagation();
                setConfirmingUnmark(true);
              }}
              className="liquid-glass-pill inline-flex items-center gap-1 px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.9} />
              <span>Desmarcar</span>
            </button>
          )}
        </div>
      )}
    </article>
  );
}
