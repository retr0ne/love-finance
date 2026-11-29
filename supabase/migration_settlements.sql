-- ============================================================================
-- Migración: Cuadre de Cuentas Automático (shared_expenses_ledger)
-- Gestiona gastos en conjunto pagados de bolsillo propio y abonos entre pareja
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Tabla: shared_expenses_ledger
create table if not exists public.shared_expenses_ledger (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('expense', 'settlement')),
  paid_by_name text not null check (paid_by_name in ('Dylan', 'Anny')),
  amount numeric not null check (amount > 0),
  dylan_share numeric not null default 0,
  anny_share numeric not null default 0,
  description text not null,
  source_type text check (
    source_type in ('item', 'payment', 'manual') or source_type is null
  ),
  source_id uuid,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now()
);

-- 2. Row Level Security (RLS) exclusivo para usuarios autenticados
alter table public.shared_expenses_ledger enable row level security;

drop policy if exists "shared_expenses_ledger_select_authenticated" on public.shared_expenses_ledger;
create policy "shared_expenses_ledger_select_authenticated"
  on public.shared_expenses_ledger for select
  using (auth.role() = 'authenticated');

drop policy if exists "shared_expenses_ledger_insert_authenticated" on public.shared_expenses_ledger;
create policy "shared_expenses_ledger_insert_authenticated"
  on public.shared_expenses_ledger for insert
  with check (auth.role() = 'authenticated');

drop policy if exists "shared_expenses_ledger_update_authenticated" on public.shared_expenses_ledger;
create policy "shared_expenses_ledger_update_authenticated"
  on public.shared_expenses_ledger for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "shared_expenses_ledger_delete_authenticated" on public.shared_expenses_ledger;
create policy "shared_expenses_ledger_delete_authenticated"
  on public.shared_expenses_ledger for delete
  using (auth.role() = 'authenticated');

-- 3. Publicación en Supabase Realtime (idempotente)
do $$
begin
  if exists (
    select 1
    from pg_publication
    where pubname = 'supabase_realtime'
  ) and not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'shared_expenses_ledger'
  ) then
    alter publication supabase_realtime add table public.shared_expenses_ledger;
  end if;
end $$;
