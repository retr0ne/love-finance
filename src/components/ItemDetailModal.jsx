import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Link2,
  Loader2,
  Paperclip,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  addMonthsToTodayISO,
  formatCurrency,
  getWarrantyStatus,
} from '../utils/formatters';
import {
  getReceiptDisplayName,
  getReceiptSignedUrl,
  isPdfReceiptPath,
} from '../utils/receiptStorage';
import { CriticalityBadge } from './ItemCard';

const WARRANTY_PRESETS = [
  { label: '6 meses', months: 6 },
  { label: '1 año', months: 12 },
  { label: '2 años', months: 24 },
];

export default function ItemDetailModal({
  item,
  onClose,
  onEdit,
  onDeleteItem,
  onAddLink,
  onDeleteLink,
  onRequestPurchase,
  onRequestPayInstallment,
  onUpdateVault,
  onUnmarkPurchase,
}) {
  const [showAddLinkForm, setShowAddLinkForm] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [url, setUrl] = useState('');
  const [price, setPrice] = useState('');
  const [savingLink, setSavingLink] = useState(false);
  const [deletingLinkId, setDeletingLinkId] = useState(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingUnmark, setConfirmingUnmark] = useState(false);
  const [revertingPurchase, setRevertingPurchase] = useState(false);
  const [deletingItem, setDeletingItem] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Estados de la Bóveda de Facturas y Garantías
  const [signedReceiptUrl, setSignedReceiptUrl] = useState(null);
  const [loadingSignedUrl, setLoadingSignedUrl] = useState(false);
  const [editingVault, setEditingVault] = useState(false);
  const [vaultFile, setVaultFile] = useState(null);
  const [removeCurrentReceipt, setRemoveCurrentReceipt] = useState(false);
  const [vaultWarrantyDate, setVaultWarrantyDate] = useState('');
  const [savingVault, setSavingVault] = useState(false);
  const vaultFileInputRef = useRef(null);

  useEffect(() => {
    if (item) {
      setShowAddLinkForm(false);
      setStoreName('');
      setUrl('');
      setPrice('');
      setConfirmingDelete(false);
      setConfirmingUnmark(false);
      setRevertingPurchase(false);
      setEditingVault(false);
      setVaultFile(null);
      setRemoveCurrentReceipt(false);
      setVaultWarrantyDate(item.warranty_expires_at || '');
      setErrorMessage('');
    }
  }, [item?.id]);

  // Carga URL firmada temporal cuando existe receipt_path
  useEffect(() => {
    let cancelled = false;

    if (!item?.receipt_path) {
      setSignedReceiptUrl(null);
      setLoadingSignedUrl(false);
      return;
    }

    setLoadingSignedUrl(true);
    getReceiptSignedUrl(item.receipt_path)
      .then((urlResult) => {
        if (!cancelled) {
          setSignedReceiptUrl(urlResult);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSignedReceiptUrl(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingSignedUrl(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [item?.receipt_path]);

  useEffect(() => {
    if (!item) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !savingLink && !deletingItem && !savingVault) {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, savingLink, deletingItem, savingVault, onClose]);

  if (!item) return null;

  const links = item.item_links || [];
  const categoryName = item.categories?.name || 'Sin categoría';
  const categoryEmoji = item.categories?.emoji || '📦';

  const pricedValues = links
    .map((l) =>
      l.price !== null && l.price !== undefined ? Number(l.price) : null
    )
    .filter((val) => val !== null && Number.isFinite(val));
  const lowestPrice =
    pricedValues.length > 1 ? Math.min(...pricedValues) : null;

  const numericLinkPrice = Number(price);
  const showLinkPricePreview =
    price !== '' && Number.isFinite(numericLinkPrice) && numericLinkPrice >= 0;

  const warrantyStatus = getWarrantyStatus(item.warranty_expires_at);
  const hasVaultData = Boolean(item.receipt_path || item.warranty_expires_at);
  const isPdf = isPdfReceiptPath(item.receipt_path);

  function openVaultEditor() {
    setVaultFile(null);
    setRemoveCurrentReceipt(false);
    setVaultWarrantyDate(item.warranty_expires_at || '');
    setEditingVault(true);
    setErrorMessage('');
  }

  function handleVaultFileSelect(event) {
    const chosen = event.target.files?.[0] || null;
    if (!chosen) return;
    if (chosen.size > 5 * 1024 * 1024) {
      setErrorMessage('La factura no debe superar 5 MB.');
      event.target.value = '';
      return;
    }
    setErrorMessage('');
    setVaultFile(chosen);
    setRemoveCurrentReceipt(false);
  }

  async function handleSaveVault(event) {
    event.preventDefault();
    if (!onUpdateVault) return;

    setSavingVault(true);
    setErrorMessage('');

    const { error } = await onUpdateVault(item, {
      receiptFile: vaultFile,
      removeReceipt: removeCurrentReceipt,
      warrantyExpiresAt: vaultWarrantyDate || null,
    });

    if (error) {
      setErrorMessage(
        error.message || 'No se pudo guardar la factura o garantía.'
      );
      setSavingVault(false);
      return;
    }

    setSavingVault(false);
    setEditingVault(false);
    setVaultFile(null);
    setRemoveCurrentReceipt(false);
  }

  async function handleAddLinkSubmit(event) {
    event.preventDefault();

    if (!storeName.trim()) {
      setErrorMessage('Ingresa el nombre de la tienda.');
      return;
    }
    if (!url.trim()) {
      setErrorMessage('Ingresa la URL del producto.');
      return;
    }

    setSavingLink(true);
    setErrorMessage('');

    const { error } = await onAddLink(item.id, {
      store_name: storeName,
      url,
      price,
    });

    if (error) {
      setErrorMessage(error.message || 'No se pudo guardar el enlace.');
      setSavingLink(false);
      return;
    }

    setStoreName('');
    setUrl('');
    setPrice('');
    setShowAddLinkForm(false);
    setSavingLink(false);
  }

  async function handleRemoveLink(linkId) {
    setDeletingLinkId(linkId);
    setErrorMessage('');
    const { error } = await onDeleteLink(linkId);
    if (error) {
      setErrorMessage(error.message || 'No se pudo eliminar el enlace.');
    }
    setDeletingLinkId(null);
  }

  async function handleConfirmDeleteItem() {
    setDeletingItem(true);
    setErrorMessage('');
    const { error } = await onDeleteItem(item.id);
    if (error) {
      setErrorMessage(error.message || 'No se pudo eliminar el objeto.');
      setDeletingItem(false);
      return;
    }
    setDeletingItem(false);
    onClose();
  }

  async function handleConfirmUnmarkPurchase() {
    if (!onUnmarkPurchase) return;
    setRevertingPurchase(true);
    setErrorMessage('');
    const { error } = await onUnmarkPurchase(item);
    if (error) {
      setErrorMessage(error.message || 'No se pudo revertir la compra.');
      setRevertingPurchase(false);
      return;
    }
    setRevertingPurchase(false);
    setConfirmingUnmark(false);
  }

  return (
    <div
      className="modal-backdrop-glass"
      onClick={() => {
        if (!savingLink && !deletingItem && !savingVault) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-detail-title"
        className="modal-panel-glass flex max-h-[88dvh] w-full max-w-md flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] p-5 pb-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                <span aria-hidden="true">{categoryEmoji}</span>
                <span>{categoryName}</span>
              </span>

              {item.criticality && <CriticalityBadge level={item.criticality} />}

              {item.is_purchased && (
                <span className="inline-flex items-center rounded-full bg-[var(--income-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--income-text)]">
                  Comprado
                </span>
              )}
            </div>

            <h2
              id="item-detail-title"
              className="text-lg font-semibold tracking-tight text-[var(--text-primary)]"
            >
              {item.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="liquid-glass-pill inline-flex h-8 w-8 shrink-0 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        {/* Cuerpo con scroll */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Resumen de precios */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
              <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                Presupuesto estimado
              </span>
              <p className="mt-0.5 text-base font-semibold tabular-nums text-[var(--text-primary)]">
                {formatCurrency(item.budget)}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
              <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                {item.is_purchased ? 'Precio real pagado' : 'Estado'}
              </span>
              {item.is_purchased ? (
                <div>
                  <p className="mt-0.5 text-base font-semibold tabular-nums text-[var(--income-text)]">
                    {formatCurrency(item.actual_price)}
                  </p>
                  {(item.payment_method || item.payer) && (
                    <p className="mt-0.5 text-[11px] font-medium text-[var(--text-primary)] opacity-85">
                      {item.payment_method === 'credito' && item.installments
                        ? `Crédito · ${item.installments} cuotas de ${formatCurrency(
                            Math.round(
                              Number(item.actual_price || 0) / item.installments
                            )
                          )}`
                        : item.payment_method === 'contado'
                          ? 'Contado'
                          : ''}
                      {item.payment_method && item.payer ? ' · ' : ''}
                      {item.payer ? `Paga: ${item.payer}` : ''}
                    </p>
                  )}
                  {item.purchased_by_profile?.name && (
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Registrado por {item.purchased_by_profile.avatar_emoji || ''}{' '}
                      {item.purchased_by_profile.name}
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-0.5 text-sm font-medium text-[var(--text-primary)] opacity-80">
                  Pendiente por comprar
                </p>
              )}
            </div>
          </div>

          {/* Progreso de cuotas si es compra a crédito */}
          {item.is_purchased &&
            item.payment_method === 'credito' &&
            Number(item.installments) > 0 && (
              <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
                {(() => {
                  const totalInst = Number(item.installments) || 1;
                  const paidInst = Math.min(
                    totalInst,
                    Math.max(0, Number(item.paid_installments) || 0)
                  );
                  const pct = Math.round((paidInst / totalInst) * 100);
                  const fullyPaid = paidInst >= totalInst;

                  return (
                    <>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        {fullyPaid ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--income-bg)] px-2.5 py-0.5 font-semibold text-[var(--income-text)]">
                            ✓ Pagado en su totalidad
                          </span>
                        ) : (
                          <span className="font-semibold text-[var(--text-primary)]">
                            Cuota {paidInst} de {totalInst} ({pct}%)
                          </span>
                        )}

                        {!fullyPaid && onRequestPayInstallment && (
                          <button
                            type="button"
                            onClick={() => onRequestPayInstallment(item)}
                            className="liquid-glass-pill inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-[var(--accent-text)]"
                          >
                            <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                            Pagar cuota
                          </button>
                        )}
                      </div>

                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--accent-soft)]">
                        <div
                          style={{
                            width: `${pct}%`,
                            backgroundColor: fullyPaid
                              ? 'var(--income-text)'
                              : 'var(--accent-primary)',
                          }}
                          className="h-full rounded-full transition-all duration-300"
                        />
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

          {/* Bóveda de Facturas y Garantías (cuando el objeto está comprado) */}
          {item.is_purchased && (
            <div className="liquid-glass space-y-3 rounded-2xl p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck
                    className="h-4 w-4 text-[var(--accent-primary)]"
                    strokeWidth={1.9}
                  />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Factura y Garantía
                  </h3>
                </div>

                {hasVaultData && !editingVault && (
                  <button
                    type="button"
                    onClick={openVaultEditor}
                    className="liquid-glass-pill inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
                  >
                    <Pencil className="h-3 w-3" strokeWidth={1.8} />
                    Cambiar / Eliminar
                  </button>
                )}
              </div>

              {!editingVault ? (
                hasVaultData ? (
                  <div className="space-y-2.5">
                    {warrantyStatus && (
                      <div
                        style={
                          warrantyStatus.state === 'expiring_soon'
                            ? {
                                backgroundColor: 'var(--crit-needed-bg)',
                                borderColor: 'var(--crit-needed-border)',
                                color: 'var(--crit-needed-text)',
                              }
                            : undefined
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                          warrantyStatus.state === 'valid'
                            ? 'border-transparent bg-[var(--income-bg)] text-[var(--income-text)]'
                            : warrantyStatus.state === 'expired'
                              ? 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                              : ''
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                        <span>{warrantyStatus.label}</span>
                      </div>
                    )}

                    {item.receipt_path && (
                      <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                        {loadingSignedUrl ? (
                          <div className="flex h-20 items-center justify-center text-xs text-[var(--text-secondary)]">
                            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                            Cargando comprobante...
                          </div>
                        ) : signedReceiptUrl && !isPdf ? (
                          <a
                            href={signedReceiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block overflow-hidden rounded-xl border border-[var(--border-subtle)]"
                          >
                            <img
                              src={signedReceiptUrl}
                              alt={`Factura de ${item.name}`}
                              className="max-h-40 w-full object-cover transition hover:opacity-95"
                            />
                          </a>
                        ) : (
                          <div className="flex items-center gap-2 px-1 py-1 text-xs text-[var(--text-primary)]">
                            <FileText
                              className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                              strokeWidth={1.9}
                            />
                            <span className="truncate font-medium">
                              {getReceiptDisplayName(item.receipt_path)}
                            </span>
                          </div>
                        )}

                        {signedReceiptUrl && (
                          <a
                            href={signedReceiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="liquid-glass-pill inline-flex w-full items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                          >
                            <span>Ver factura</span>
                            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.8} />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={openVaultEditor}
                    className="liquid-glass-pill inline-flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                    Adjuntar factura o garantía
                  </button>
                )
              ) : (
                /* Editor inline de factura y garantía */
                <form onSubmit={handleSaveVault} className="space-y-3 pt-1">
                  <input
                    ref={vaultFileInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleVaultFileSelect}
                    disabled={savingVault}
                    className="hidden"
                  />

                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
                      Archivo de factura (imagen o PDF, máx. 5 MB)
                    </span>

                    {vaultFile ? (
                      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs">
                        <span className="truncate font-medium text-[var(--text-primary)]">
                          {vaultFile.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setVaultFile(null);
                            if (vaultFileInputRef.current) {
                              vaultFileInputRef.current.value = '';
                            }
                          }}
                          className="rounded-full p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : item.receipt_path && !removeCurrentReceipt ? (
                      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs">
                        <span className="truncate text-[var(--text-primary)]">
                          {getReceiptDisplayName(item.receipt_path)}
                        </span>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => vaultFileInputRef.current?.click()}
                            className="liquid-glass-pill px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
                          >
                            Cambiar
                          </button>
                          <button
                            type="button"
                            onClick={() => setRemoveCurrentReceipt(true)}
                            className="rounded-full p-1.5 text-[var(--error-text)] hover:bg-[var(--error-bg)]"
                            title="Eliminar factura"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={savingVault}
                        onClick={() => vaultFileInputRef.current?.click()}
                        className="liquid-glass-pill inline-flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
                      >
                        <Paperclip className="h-3.5 w-3.5" strokeWidth={1.9} />
                        Seleccionar imagen o PDF
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="detail-warranty-date"
                        className="text-[11px] font-medium text-[var(--text-secondary)]"
                      >
                        Vencimiento de garantía
                      </label>
                      {vaultWarrantyDate && (
                        <button
                          type="button"
                          onClick={() => setVaultWarrantyDate('')}
                          className="text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          Quitar fecha
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {WARRANTY_PRESETS.map((preset) => (
                        <button
                          key={preset.months}
                          type="button"
                          disabled={savingVault}
                          onClick={() =>
                            setVaultWarrantyDate(addMonthsToTodayISO(preset.months))
                          }
                          className="liquid-glass-pill px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
                        >
                          +{preset.label}
                        </button>
                      ))}
                    </div>

                    <input
                      id="detail-warranty-date"
                      type="date"
                      value={vaultWarrantyDate}
                      onChange={(e) => setVaultWarrantyDate(e.target.value)}
                      disabled={savingVault}
                      className="input-base py-2 text-xs"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={savingVault}
                      onClick={() => setEditingVault(false)}
                      className="btn-secondary flex-1 py-2 text-xs"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={savingVault}
                      className="btn-primary flex-1 py-2 text-xs"
                    >
                      {savingVault ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Guardando...
                        </>
                      ) : (
                        'Guardar bóveda'
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Sección de enlaces de tiendas */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Link2
                  className="h-4 w-4 text-[var(--text-secondary)]"
                  strokeWidth={1.8}
                />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Enlaces de tiendas ({links.length})
                </h3>
              </div>

              {!showAddLinkForm && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAddLinkForm(true);
                    setErrorMessage('');
                  }}
                  className="liquid-glass-pill inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--accent-text)]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                  Agregar enlace
                </button>
              )}
            </div>

            {links.length === 0 && !showAddLinkForm ? (
              <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 px-4 py-5 text-center">
                <p className="text-xs font-medium text-[var(--text-primary)]">
                  Sin enlaces guardados
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                  Guarda opciones de distintas tiendas para comparar precios.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {links.map((link) => {
                  const hasPrice =
                    link.price !== null && link.price !== undefined;
                  const isCheapest =
                    hasPrice &&
                    lowestPrice !== null &&
                    Number(link.price) === lowestPrice;

                  return (
                    <li
                      key={link.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                            {link.store_name}
                          </span>
                          {isCheapest && (
                            <span className="rounded-full bg-[var(--income-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--income-text)]">
                              Mejor precio
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[11px] text-[var(--text-secondary)]">
                          {hasPrice
                            ? formatCurrency(link.price)
                            : 'Precio sin especificar'}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Abrir ${link.store_name} en nueva pestaña`}
                          className="liquid-glass-pill inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                        >
                          <span>Abrir</span>
                          <ExternalLink className="h-3 w-3" strokeWidth={1.8} />
                        </a>

                        <button
                          type="button"
                          disabled={deletingLinkId === link.id}
                          onClick={() => handleRemoveLink(link.id)}
                          aria-label={`Eliminar enlace de ${link.store_name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:bg-[var(--error-bg)] hover:text-[var(--error-text)] disabled:opacity-50"
                        >
                          {deletingLinkId === link.id ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              strokeWidth={2}
                            />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                          )}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {showAddLinkForm && (
              <form
                onSubmit={handleAddLinkSubmit}
                className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5"
                noValidate
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Nuevo enlace de tienda
                  </span>
                  <button
                    type="button"
                    disabled={savingLink}
                    onClick={() => {
                      setShowAddLinkForm(false);
                      setErrorMessage('');
                    }}
                    className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Cancelar
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="link-store"
                      className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      Tienda
                    </label>
                    <input
                      id="link-store"
                      type="text"
                      maxLength={60}
                      placeholder="Ej. Homecenter"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      autoFocus
                      disabled={savingLink}
                      className="input-base py-2 text-xs"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label
                        htmlFor="link-price"
                        className="text-[11px] font-medium text-[var(--text-secondary)]"
                      >
                        Precio <span className="opacity-75">(opcional)</span>
                      </label>
                      {showLinkPricePreview && (
                        <span className="text-[11px] font-medium text-[var(--accent-text)]">
                          {formatCurrency(numericLinkPrice)}
                        </span>
                      )}
                    </div>
                    <input
                      id="link-price"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      placeholder="Ej. 329900"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      disabled={savingLink}
                      className="input-base py-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="link-url"
                    className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]"
                  >
                    URL del producto
                  </label>
                  <input
                    id="link-url"
                    type="url"
                    placeholder="https://..."
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    disabled={savingLink}
                    className="input-base py-2 text-xs"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingLink}
                  className="btn-primary w-full py-2 text-xs"
                >
                  {savingLink ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                      Guardando enlace...
                    </>
                  ) : (
                    'Guardar enlace'
                  )}
                </button>
              </form>
            )}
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
        </div>

        {/* Pie con acción principal de compra + Editar / Eliminar objeto */}
        <div className="space-y-2.5 border-t border-[var(--border-subtle)] p-4">
          {!item.is_purchased ? (
            <button
              type="button"
              onClick={() => onRequestPurchase?.(item)}
              className="btn-primary w-full py-2.5 text-xs"
            >
              <CheckCircle2 className="h-4 w-4" strokeWidth={2} />
              Marcar como comprado
            </button>
          ) : confirmingUnmark ? (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2">
              <span className="text-xs font-medium text-[var(--text-primary)]">
                ¿Revertir a pendiente?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={revertingPurchase}
                  onClick={() => setConfirmingUnmark(false)}
                  className="liquid-glass-pill px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={revertingPurchase}
                  onClick={handleConfirmUnmarkPurchase}
                  className="btn-primary px-3 py-1 text-xs"
                >
                  {revertingPurchase && (
                    <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2} />
                  )}
                  Sí, revertir
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setConfirmingDelete(false);
                setConfirmingUnmark(true);
              }}
              className="btn-secondary w-full py-2 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.9} />
              Revertir compra
            </button>
          )}

          {confirmingDelete ? (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--error-border)] bg-[var(--error-bg)] px-3 py-2">
              <span className="text-xs font-medium text-[var(--error-text)]">
                ¿Eliminar este objeto?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={deletingItem}
                  onClick={() => setConfirmingDelete(false)}
                  className="liquid-glass-pill px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                >
                  No
                </button>
                <button
                  type="button"
                  disabled={deletingItem}
                  onClick={handleConfirmDeleteItem}
                  className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {deletingItem ? (
                    <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2} />
                  ) : null}
                  Sí, eliminar
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmingUnmark(false);
                  setConfirmingDelete(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-transparent px-3 py-2 text-xs font-medium text-[var(--error-text)] transition hover:border-[var(--error-border)] hover:bg-[var(--error-bg)]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                Eliminar
              </button>

              <button
                type="button"
                onClick={() => onEdit(item)}
                className="btn-secondary py-2 text-xs"
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} />
                Editar objeto
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
