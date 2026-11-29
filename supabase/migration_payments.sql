-- ============================================================================
-- Migración: Módulo de Pagos Pendientes (scheduled_payments y payment_logs)
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Tabla: scheduled_payments
create table if not exists public.scheduled_payments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (
    category in (
      'Vivienda',
      'Luz',
      'Agua',
      'Gas',
      'Internet',
      'Mercado',
      'Suscripciones',
      'Transporte',
      'Otros'
    )
  ),
  amount numeric not null,
  frequency text not null check (frequency in ('mensual', 'unico')),
  due_day int check (due_day >= 1 and due_day <= 31),
  due_date date,
  payer text not null default 'Conjunto' check (payer in ('Dylan', 'Anny', 'Conjunto')),
  is_active boolean default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now()
);

-- 2. Tabla: payment_logs
create table if not exists public.payment_logs (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.scheduled_payments(id) on delete cascade,
  period text not null,
  actual_amount numeric not null,
  payer text not null check (payer in ('Dylan', 'Anny', 'Conjunto')),
  paid_by uuid references public.profiles(id) on delete set null,
  movement_id uuid references public.budget_movements(id) on delete set null,
  paid_at timestamptz default now(),
  created_at timestamptz default now(),
  unique (payment_id, period)
);

-- ============================================================================
-- Row Level Security (RLS)
-- Acceso exclusivo a usuarios autenticados: auth.role() = 'authenticated'
-- ============================================================================

alter table public.scheduled_payments enable row level security;
alter table public.payment_logs enable row level security;

-- Políticas para: scheduled_payments
create policy "scheduled_payments_select_authenticated"
  on public.scheduled_payments for select
  using (auth.role() = 'authenticated');

create policy "scheduled_payments_insert_authenticated"
  on public.scheduled_payments for insert
  with check (auth.role() = 'authenticated');

create policy "scheduled_payments_update_authenticated"
  on public.scheduled_payments for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "scheduled_payments_delete_authenticated"
  on public.scheduled_payments for delete
  using (auth.role() = 'authenticated');

-- Políticas para: payment_logs
create policy "payment_logs_select_authenticated"
  on public.payment_logs for select
  using (auth.role() = 'authenticated');

create policy "payment_logs_insert_authenticated"
  on public.payment_logs for insert
  with check (auth.role() = 'authenticated');

create policy "payment_logs_update_authenticated"
  on public.payment_logs for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "payment_logs_delete_authenticated"
  on public.payment_logs for delete
  using (auth.role() = 'authenticated');
