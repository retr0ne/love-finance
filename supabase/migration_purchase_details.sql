-- ============================================================================
-- Migración: Detalles de pago y encargado de compra en la tabla items
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================================

alter table public.items
  add column if not exists payment_method text
    check (payment_method in ('contado', 'credito')),
  add column if not exists installments int
    check (installments > 0),
  add column if not exists payer text
    check (payer in ('Dylan', 'Anny', 'Conjunto'));
