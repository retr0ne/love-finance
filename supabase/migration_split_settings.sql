-- ============================================================================
-- Migración: Reparto Proporcional por Ingresos (household_settings)
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================================

-- 1. Tabla de configuración global única (id = 1)
create table if not exists public.household_settings (
  id int primary key default 1 check (id = 1),
  split_mode text not null default 'equal'
    check (split_mode in ('equal', 'proportional', 'custom')),
  dylan_income numeric default 0,
  anny_income numeric default 0,
  dylan_percentage numeric not null default 50
    check (dylan_percentage >= 0 and dylan_percentage <= 100),
  anny_percentage numeric not null default 50
    check (anny_percentage >= 0 and anny_percentage <= 100),
  updated_at timestamptz default now()
);

-- 2. Fila inicial por defecto (50% / 50%)
insert into public.household_settings (
  id,
  split_mode,
  dylan_income,
  anny_income,
  dylan_percentage,
  anny_percentage
)
values (1, 'equal', 0, 0, 50, 50)
on conflict (id) do nothing;

-- 3. Row Level Security (RLS) solo para usuarios autenticados
alter table public.household_settings enable row level security;

drop policy if exists "household_settings_select_authenticated" on public.household_settings;
create policy "household_settings_select_authenticated"
  on public.household_settings for select
  using (auth.role() = 'authenticated');

drop policy if exists "household_settings_insert_authenticated" on public.household_settings;
create policy "household_settings_insert_authenticated"
  on public.household_settings for insert
  with check (auth.role() = 'authenticated');

drop policy if exists "household_settings_update_authenticated" on public.household_settings;
create policy "household_settings_update_authenticated"
  on public.household_settings for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "household_settings_delete_authenticated" on public.household_settings;
create policy "household_settings_delete_authenticated"
  on public.household_settings for delete
  using (auth.role() = 'authenticated');

-- 4. Publicación en Supabase Realtime (idempotente)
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
      and tablename = 'household_settings'
  ) then
    alter publication supabase_realtime add table public.household_settings;
  end if;
end $$;
