-- ============================================================================
-- Migración: Control Financiero Preciso
-- 1. Seguimiento de cuotas pagadas en items (paid_installments)
-- 2. Tabla savings_pockets (Bolsillos de Ahorro) + RLS
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Columna paid_installments en items
alter table public.items
  add column if not exists paid_installments int default 0
    check (paid_installments >= 0);

-- Inicializa en 1 las compras a crédito ya existentes que estaban en 0
update public.items
set paid_installments = 1
where is_purchased = true
  and payment_method = 'credito'
  and coalesce(paid_installments, 0) = 0;

-- 2. Tabla: savings_pockets (Bolsillos de Ahorro)
create table if not exists public.savings_pockets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  emoji text not null default '🏦',
  target_amount numeric,
  current_amount numeric not null default 0 check (current_amount >= 0),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now()
);

-- ============================================================================
-- Row Level Security (RLS)
-- Acceso exclusivo a usuarios autenticados: auth.role() = 'authenticated'
-- ============================================================================

alter table public.savings_pockets enable row level security;

create policy "savings_pockets_select_authenticated"
  on public.savings_pockets for select
  using (auth.role() = 'authenticated');

create policy "savings_pockets_insert_authenticated"
  on public.savings_pockets for insert
  with check (auth.role() = 'authenticated');

create policy "savings_pockets_update_authenticated"
  on public.savings_pockets for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "savings_pockets_delete_authenticated"
  on public.savings_pockets for delete
  using (auth.role() = 'authenticated');
