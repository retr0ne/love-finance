-- ============================================================================
-- Migración: Sincronización en Tiempo Real (Supabase Realtime)
-- Habilita eventos postgres_changes para todas las tablas compartidas
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================================

do $$
declare
  tbl text;
  shared_tables text[] := array[
    'budget_movements',
    'items',
    'item_links',
    'scheduled_payments',
    'payment_logs',
    'savings_pockets'
  ];
begin
  foreach tbl in array shared_tables loop
    if exists (
      select 1
      from information_schema.tables
      where table_schema = 'public'
        and table_name = tbl
    ) and not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;
