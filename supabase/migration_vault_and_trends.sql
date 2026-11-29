-- ============================================================================
-- Migración: Bóveda de Facturas y Garantías + Bucket Privado en Storage
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================================

-- 1. Nuevas columnas en la tabla items
alter table public.items
  add column if not exists receipt_path text,
  add column if not exists warranty_expires_at date;

-- 2. Bucket privado 'receipts' en Supabase Storage
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

-- 3. Políticas RLS en storage.objects para el bucket 'receipts'
drop policy if exists "receipts_select_authenticated" on storage.objects;
create policy "receipts_select_authenticated"
  on storage.objects for select
  using (
    bucket_id = 'receipts'
    and auth.role() = 'authenticated'
  );

drop policy if exists "receipts_insert_authenticated" on storage.objects;
create policy "receipts_insert_authenticated"
  on storage.objects for insert
  with check (
    bucket_id = 'receipts'
    and auth.role() = 'authenticated'
  );

drop policy if exists "receipts_update_authenticated" on storage.objects;
create policy "receipts_update_authenticated"
  on storage.objects for update
  using (
    bucket_id = 'receipts'
    and auth.role() = 'authenticated'
  )
  with check (
    bucket_id = 'receipts'
    and auth.role() = 'authenticated'
  );

drop policy if exists "receipts_delete_authenticated" on storage.objects;
create policy "receipts_delete_authenticated"
  on storage.objects for delete
  using (
    bucket_id = 'receipts'
    and auth.role() = 'authenticated'
  );
