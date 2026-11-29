import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { deleteReceipt, uploadReceipt } from '../utils/receiptStorage';

const FALLBACK_CATEGORIES = [
  { id: 1, name: 'Electrodomésticos', emoji: '🔌', sort_order: 1 },
  { id: 2, name: 'Cocina', emoji: '🍳', sort_order: 2 },
  { id: 3, name: 'Decoración', emoji: '🪴', sort_order: 3 },
  { id: 4, name: 'Dormitorio', emoji: '🛏️', sort_order: 4 },
  { id: 5, name: 'Baño', emoji: '🚿', sort_order: 5 },
  { id: 6, name: 'Aseo', emoji: '🧹', sort_order: 6 },
  { id: 7, name: 'Muebles', emoji: '🛋️', sort_order: 7 },
  { id: 8, name: 'Herramientas', emoji: '🛠️', sort_order: 8 },
];

const ITEM_SELECT_QUERY = `
  id,
  name,
  category_id,
  budget,
  actual_price,
  payment_method,
  installments,
  paid_installments,
  payer,
  receipt_path,
  warranty_expires_at,
  criticality,
  is_purchased,
  purchased_by,
  created_by,
  created_at,
  categories (
    id,
    name,
    emoji,
    sort_order
  ),
  item_links (
    id,
    item_id,
    store_name,
    url,
    price,
    created_at
  )
`;

function normalizeUrl(rawUrl) {
  const trimmed = rawUrl?.trim() || '';
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

function normalizeItem(rawItem, profilesMap) {
  const sortedLinks = [...(rawItem.item_links || [])].sort(
    (a, b) => new Date(a.created_at) - new Date(b.created_at)
  );

  return {
    ...rawItem,
    paid_installments: Number(rawItem.paid_installments) || 0,
    item_links: sortedLinks,
    purchased_by_profile: rawItem.purchased_by
      ? profilesMap.get(rawItem.purchased_by) || null
      : null,
    created_by_profile: rawItem.created_by
      ? profilesMap.get(rawItem.created_by) || null
      : null,
  };
}

export function useItems({ onBudgetChange } = {}) {
  const { user, profile } = useAuth();
  const userId = user?.id ?? null;
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [profilesMap, setProfilesMap] = useState(() => new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const hasLoadedOnceRef = useRef(false);

  const refreshItems = useCallback(
    async ({ silent = false } = {}) => {
      if (!userId || !isSupabaseConfigured) {
        setCategories(FALLBACK_CATEGORIES);
        setItems([]);
        hasLoadedOnceRef.current = false;
        setLoading(false);
        return;
      }

      const showLoader = !silent && !hasLoadedOnceRef.current;
      if (showLoader) {
        setLoading(true);
      }
      setError(null);

      try {
        const [categoriesRes, itemsRes, profilesRes] = await Promise.all([
          supabase
            .from('categories')
            .select('id, name, emoji, sort_order')
            .order('sort_order', { ascending: true }),
          supabase
            .from('items')
            .select(ITEM_SELECT_QUERY)
            .order('created_at', { ascending: false }),
          supabase.from('profiles').select('id, name, avatar_emoji'),
        ]);

        if (categoriesRes.error) throw categoriesRes.error;
        if (itemsRes.error) throw itemsRes.error;

        const nextProfilesMap = new Map();
        for (const p of profilesRes.data || []) {
          nextProfilesMap.set(p.id, p);
        }
        const currentProfile = profileRef.current;
        if (currentProfile?.id && !nextProfilesMap.has(currentProfile.id)) {
          nextProfilesMap.set(currentProfile.id, currentProfile);
        }

        hasLoadedOnceRef.current = true;
        setProfilesMap(nextProfilesMap);
        setCategories(
          categoriesRes.data?.length ? categoriesRes.data : FALLBACK_CATEGORIES
        );
        setItems(
          (itemsRes.data || []).map((item) => normalizeItem(item, nextProfilesMap))
        );
      } catch (err) {
        setError(err.message || 'No se pudieron cargar los objetos.');
      } finally {
        if (showLoader) {
          setLoading(false);
        }
      }
    },
    [userId]
  );

  useEffect(() => {
    refreshItems();
  }, [refreshItems]);

  const pendingTotal = useMemo(() => {
    return items.reduce((sum, item) => {
      if (item.is_purchased) return sum;
      return sum + (Number(item.budget) || 0);
    }, 0);
  }, [items]);

  const createItem = useCallback(
    async ({ name, category_id, budget, criticality }) => {
      if (!user) {
        return { data: null, error: new Error('Sesión no iniciada.') };
      }

      const trimmedName = name?.trim();
      if (!trimmedName) {
        return { data: null, error: new Error('El nombre del objeto es obligatorio.') };
      }

      const numericBudget = Math.round(Number(budget));
      if (!Number.isFinite(numericBudget) || numericBudget < 0) {
        return { data: null, error: new Error('Ingresa un presupuesto válido.') };
      }

      const { data, error: insertError } = await supabase
        .from('items')
        .insert({
          name: trimmedName,
          category_id: category_id ? Number(category_id) : null,
          budget: numericBudget,
          criticality: criticality || 'Necesario',
          is_purchased: false,
          paid_installments: 0,
          created_by: user.id,
        })
        .select(ITEM_SELECT_QUERY)
        .single();

      if (insertError) {
        return { data: null, error: insertError };
      }

      const nextMap = new Map(profilesMap);
      if (profile?.id) nextMap.set(profile.id, profile);
      const normalized = normalizeItem(data, nextMap);

      setItems((prev) => [normalized, ...prev]);
      return { data: normalized, error: null };
    },
    [user, profile, profilesMap]
  );

  const updateItem = useCallback(
    async (itemId, { name, category_id, budget, criticality }) => {
      const trimmedName = name?.trim();
      if (!trimmedName) {
        return { data: null, error: new Error('El nombre del objeto es obligatorio.') };
      }

      const numericBudget = Math.round(Number(budget));
      if (!Number.isFinite(numericBudget) || numericBudget < 0) {
        return { data: null, error: new Error('Ingresa un presupuesto válido.') };
      }

      const { data, error: updateError } = await supabase
        .from('items')
        .update({
          name: trimmedName,
          category_id: category_id ? Number(category_id) : null,
          budget: numericBudget,
          criticality: criticality || 'Necesario',
        })
        .eq('id', itemId)
        .select(ITEM_SELECT_QUERY)
        .single();

      if (updateError) {
        return { data: null, error: updateError };
      }

      const normalized = normalizeItem(data, profilesMap);
      setItems((prev) =>
        prev.map((existing) => (existing.id === itemId ? normalized : existing))
      );

      return { data: normalized, error: null };
    },
    [profilesMap]
  );

  const deleteItem = useCallback(
    async (itemId) => {
      const target = items.find((i) => i.id === itemId);

      if (target?.receipt_path) {
        await deleteReceipt(target.receipt_path);
      }

      if (target?.is_purchased) {
        await supabase
          .from('budget_movements')
          .delete()
          .eq('item_id', itemId)
          .eq('type', 'compra');
      }

      const { error: deleteError } = await supabase
        .from('items')
        .delete()
        .eq('id', itemId);

      if (deleteError) {
        return { error: deleteError };
      }

      setItems((prev) => prev.filter((existing) => existing.id !== itemId));

      if (target?.is_purchased && onBudgetChange) {
        await onBudgetChange();
      }

      return { error: null };
    },
    [items, onBudgetChange]
  );

  const addLink = useCallback(async (itemId, { store_name, url, price }) => {
    const cleanStore = store_name?.trim();
    const cleanUrl = normalizeUrl(url);

    if (!cleanStore) {
      return { data: null, error: new Error('Ingresa el nombre de la tienda.') };
    }
    if (!cleanUrl) {
      return { data: null, error: new Error('Ingresa la URL del enlace.') };
    }

    let numericPrice = null;
    if (price !== '' && price !== null && price !== undefined) {
      const parsed = Math.round(Number(price));
      if (!Number.isFinite(parsed) || parsed < 0) {
        return { data: null, error: new Error('El precio del enlace no es válido.') };
      }
      numericPrice = parsed;
    }

    const { data, error: insertError } = await supabase
      .from('item_links')
      .insert({
        item_id: itemId,
        store_name: cleanStore,
        url: cleanUrl,
        price: numericPrice,
      })
      .select('id, item_id, store_name, url, price, created_at')
      .single();

    if (insertError) {
      return { data: null, error: insertError };
    }

    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? { ...item, item_links: [...(item.item_links || []), data] }
          : item
      )
    );

    return { data, error: null };
  }, []);

  const deleteLink = useCallback(async (linkId) => {
    const { error: deleteError } = await supabase
      .from('item_links')
      .delete()
      .eq('id', linkId);

    if (deleteError) {
      return { error: deleteError };
    }

    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        item_links: (item.item_links || []).filter((link) => link.id !== linkId),
      }))
    );

    return { error: null };
  }, []);

  const markAsPurchased = useCallback(
    async (item, purchaseData) => {
      if (!user) {
        return { data: null, error: new Error('Sesión no iniciada.') };
      }

      const normalizedInput =
        typeof purchaseData === 'object' && purchaseData !== null
          ? purchaseData
          : {
              actualPrice: purchaseData,
              paymentMethod: 'contado',
              installments: null,
              payer: 'Conjunto',
              deductFromBudget: true,
            };

      const {
        actualPrice,
        paymentMethod = 'contado',
        installments = null,
        payer = 'Conjunto',
        deductFromBudget = true,
        receiptFile = null,
        warrantyExpiresAt = null,
      } = normalizedInput;

      const numericPrice = Math.round(Number(actualPrice));
      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        return {
          data: null,
          error: new Error('Ingresa un precio real pagado válido.'),
        };
      }

      const validMethod = paymentMethod === 'credito' ? 'credito' : 'contado';
      const parsedInstallments =
        validMethod === 'credito' ? Math.round(Number(installments)) : null;

      if (
        validMethod === 'credito' &&
        (!Number.isFinite(parsedInstallments) || parsedInstallments < 2)
      ) {
        return {
          data: null,
          error: new Error('Ingresa un número de cuotas válido (mínimo 2).'),
        };
      }

      const validPayer = ['Dylan', 'Anny', 'Conjunto'].includes(payer)
        ? payer
        : 'Conjunto';

      const initialPaidInstallments =
        validMethod === 'credito' ? (deductFromBudget ? 1 : 0) : 0;

      let uploadedReceiptPath = item.receipt_path || null;
      let didUploadNewReceipt = false;

      if (receiptFile) {
        try {
          uploadedReceiptPath = await uploadReceipt(item.id, receiptFile);
          didUploadNewReceipt = true;
        } catch (uploadErr) {
          return { data: null, error: uploadErr };
        }
      }

      const { data: updatedItem, error: updateError } = await supabase
        .from('items')
        .update({
          is_purchased: true,
          actual_price: numericPrice,
          payment_method: validMethod,
          installments: validMethod === 'credito' ? parsedInstallments : null,
          paid_installments: initialPaidInstallments,
          payer: validPayer,
          receipt_path: uploadedReceiptPath,
          warranty_expires_at: warrantyExpiresAt || null,
          purchased_by: user.id,
        })
        .eq('id', item.id)
        .select(ITEM_SELECT_QUERY)
        .single();

      if (updateError) {
        if (didUploadNewReceipt && uploadedReceiptPath) {
          await deleteReceipt(uploadedReceiptPath);
        }
        return { data: null, error: updateError };
      }

      if (didUploadNewReceipt && item.receipt_path && item.receipt_path !== uploadedReceiptPath) {
        await deleteReceipt(item.receipt_path);
      }

      // Evita duplicados si existía algún movimiento previo para este item
      await supabase
        .from('budget_movements')
        .delete()
        .eq('item_id', item.id)
        .eq('type', 'compra');

      if (deductFromBudget) {
        const movementAmount =
          validMethod === 'credito'
            ? Math.round(numericPrice / parsedInstallments)
            : numericPrice;

        const movementNote =
          validMethod === 'credito'
            ? `Compra (1ra de ${parsedInstallments} cuotas · ${validPayer}): ${item.name}`
            : `Compra (Contado · ${validPayer}): ${item.name}`;

        const { error: movementError } = await supabase
          .from('budget_movements')
          .insert({
            user_id: user.id,
            type: 'compra',
            amount: movementAmount,
            item_id: item.id,
            note: movementNote,
          });

        if (movementError) {
          if (didUploadNewReceipt && uploadedReceiptPath) {
            await deleteReceipt(uploadedReceiptPath);
          }
          await supabase
            .from('items')
            .update({
              is_purchased: false,
              actual_price: null,
              payment_method: null,
              installments: null,
              paid_installments: 0,
              payer: null,
              receipt_path: null,
              warranty_expires_at: null,
              purchased_by: null,
            })
            .eq('id', item.id);

          return { data: null, error: movementError };
        }
      }

      const nextMap = new Map(profilesMap);
      if (profile?.id) nextMap.set(profile.id, profile);
      const normalized = normalizeItem(updatedItem, nextMap);

      setItems((prev) =>
        prev.map((existing) => (existing.id === item.id ? normalized : existing))
      );

      if (onBudgetChange) {
        await onBudgetChange();
      }

      return { data: normalized, error: null };
    },
    [user, profile, profilesMap, onBudgetChange]
  );

  const payNextInstallment = useCallback(
    async (item, { amount, deductFromBudget = true }) => {
      if (!user) {
        return { data: null, error: new Error('Sesión no iniciada.') };
      }

      const totalInstallments = Number(item.installments) || 0;
      const currentPaid = Number(item.paid_installments) || 0;

      if (
        !item.is_purchased ||
        item.payment_method !== 'credito' ||
        totalInstallments <= 0
      ) {
        return {
          data: null,
          error: new Error('Este objeto no corresponde a una compra a crédito.'),
        };
      }

      if (currentPaid >= totalInstallments) {
        return {
          data: null,
          error: new Error('Todas las cuotas de esta compra ya fueron pagadas.'),
        };
      }

      const numericAmount = Math.round(Number(amount));
      if (!Number.isFinite(numericAmount) || numericAmount < 0) {
        return {
          data: null,
          error: new Error('Ingresa un valor de cuota válido.'),
        };
      }

      const nextNumber = Math.min(totalInstallments, currentPaid + 1);

      const { data: updatedItem, error: updateError } = await supabase
        .from('items')
        .update({
          paid_installments: nextNumber,
        })
        .eq('id', item.id)
        .select(ITEM_SELECT_QUERY)
        .single();

      if (updateError) {
        return { data: null, error: updateError };
      }

      if (deductFromBudget) {
        const payerLabel = item.payer || 'Conjunto';
        const note = `Cuota ${nextNumber}/${totalInstallments} (${payerLabel}): ${item.name}`;

        const { error: movementError } = await supabase
          .from('budget_movements')
          .insert({
            user_id: user.id,
            type: 'compra',
            amount: numericAmount,
            item_id: item.id,
            note,
          });

        if (movementError) {
          await supabase
            .from('items')
            .update({ paid_installments: currentPaid })
            .eq('id', item.id);

          return { data: null, error: movementError };
        }
      }

      const normalized = normalizeItem(updatedItem, profilesMap);
      setItems((prev) =>
        prev.map((existing) => (existing.id === item.id ? normalized : existing))
      );

      if (deductFromBudget && onBudgetChange) {
        await onBudgetChange();
      }

      return { data: normalized, error: null };
    },
    [user, profilesMap, onBudgetChange]
  );

  const updateItemVault = useCallback(
    async (
      item,
      { receiptFile = null, removeReceipt = false, warrantyExpiresAt }
    ) => {
      let nextReceiptPath = item.receipt_path || null;
      let uploadedNewPath = null;

      if (receiptFile) {
        try {
          uploadedNewPath = await uploadReceipt(item.id, receiptFile);
          nextReceiptPath = uploadedNewPath;
        } catch (uploadErr) {
          return { data: null, error: uploadErr };
        }
      } else if (removeReceipt) {
        nextReceiptPath = null;
      }

      const nextWarranty =
        warrantyExpiresAt === undefined
          ? item.warranty_expires_at || null
          : warrantyExpiresAt || null;

      const { data: updatedItem, error: updateError } = await supabase
        .from('items')
        .update({
          receipt_path: nextReceiptPath,
          warranty_expires_at: nextWarranty,
        })
        .eq('id', item.id)
        .select(ITEM_SELECT_QUERY)
        .single();

      if (updateError) {
        if (uploadedNewPath) {
          await deleteReceipt(uploadedNewPath);
        }
        return { data: null, error: updateError };
      }

      if ((uploadedNewPath || removeReceipt) && item.receipt_path && item.receipt_path !== nextReceiptPath) {
        await deleteReceipt(item.receipt_path);
      }

      const normalized = normalizeItem(updatedItem, profilesMap);
      setItems((prev) =>
        prev.map((existing) => (existing.id === item.id ? normalized : existing))
      );

      return { data: normalized, error: null };
    },
    [profilesMap]
  );

  const unmarkAsPurchased = useCallback(
    async (item) => {
      if (item.receipt_path) {
        await deleteReceipt(item.receipt_path);
      }

      const { data: updatedItem, error: updateError } = await supabase
        .from('items')
        .update({
          is_purchased: false,
          actual_price: null,
          payment_method: null,
          installments: null,
          paid_installments: 0,
          payer: null,
          receipt_path: null,
          warranty_expires_at: null,
          purchased_by: null,
        })
        .eq('id', item.id)
        .select(ITEM_SELECT_QUERY)
        .single();

      if (updateError) {
        return { data: null, error: updateError };
      }

      const { error: deleteMovementError } = await supabase
        .from('budget_movements')
        .delete()
        .eq('item_id', item.id)
        .eq('type', 'compra');

      if (deleteMovementError) {
        return { data: null, error: deleteMovementError };
      }

      const normalized = normalizeItem(updatedItem, profilesMap);
      setItems((prev) =>
        prev.map((existing) => (existing.id === item.id ? normalized : existing))
      );

      if (onBudgetChange) {
        await onBudgetChange();
      }

      return { data: normalized, error: null };
    },
    [profilesMap, onBudgetChange]
  );

  return {
    categories,
    items,
    pendingTotal,
    loading,
    error,
    refreshItems,
    createItem,
    updateItem,
    deleteItem,
    addLink,
    deleteLink,
    markAsPurchased,
    payNextInstallment,
    updateItemVault,
    unmarkAsPurchased,
  };
}
