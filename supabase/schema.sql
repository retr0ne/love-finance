-- ============================================================================
-- Esquema de Base de Datos: Lista de Compras del Hogar (Dylan & Anny)
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Tabla: profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  avatar_emoji text
);

-- 2. Tabla: categories
create table if not exists public.categories (
  id serial primary key,
  name text not null,
  emoji text not null,
  sort_order int not null
);

-- Insert inicial con las 8 categorías exactas
insert into public.categories (name, emoji, sort_order)
values
  ('Electrodomésticos', '🔌', 1),
  ('Cocina', '🍳', 2),
  ('Decoración', '🪴', 3),
  ('Dormitorio', '🛏️', 4),
  ('Baño', '🚿', 5),
  ('Aseo', '🧹', 6),
  ('Muebles', '🛋️', 7),
  ('Herramientas', '🛠️', 8);

-- 3. Tabla: items
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category_id int references public.categories(id) on delete set null,
  budget numeric not null,
  actual_price numeric,
  criticality text check (criticality in ('Urgente', 'Necesario', 'Deseable', 'Lujo')),
  is_purchased boolean default false,
  purchased_by uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now()
);

-- 4. Tabla: item_links
create table if not exists public.item_links (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  store_name text not null,
  url text not null,
  price numeric,
  created_at timestamptz default now()
);

-- 5. Tabla: budget_movements
create table if not exists public.budget_movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  amount numeric not null,
  type text check (type in ('ingreso', 'compra')),
  note text,
  item_id uuid references public.items(id) on delete set null,
  created_at timestamptz default now()
);

-- ============================================================================
-- Row Level Security (RLS)
-- Acceso exclusivo a usuarios autenticados: auth.role() = 'authenticated'
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.items enable row level security;
alter table public.item_links enable row level security;
alter table public.budget_movements enable row level security;

-- Políticas para: profiles
create policy "profiles_select_authenticated"
  on public.profiles for select
  using (auth.role() = 'authenticated');

create policy "profiles_insert_authenticated"
  on public.profiles for insert
  with check (auth.role() = 'authenticated');

create policy "profiles_update_authenticated"
  on public.profiles for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "profiles_delete_authenticated"
  on public.profiles for delete
  using (auth.role() = 'authenticated');

-- Políticas para: categories
create policy "categories_select_authenticated"
  on public.categories for select
  using (auth.role() = 'authenticated');

create policy "categories_insert_authenticated"
  on public.categories for insert
  with check (auth.role() = 'authenticated');

create policy "categories_update_authenticated"
  on public.categories for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "categories_delete_authenticated"
  on public.categories for delete
  using (auth.role() = 'authenticated');

-- Políticas para: items
create policy "items_select_authenticated"
  on public.items for select
  using (auth.role() = 'authenticated');

create policy "items_insert_authenticated"
  on public.items for insert
  with check (auth.role() = 'authenticated');

create policy "items_update_authenticated"
  on public.items for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "items_delete_authenticated"
  on public.items for delete
  using (auth.role() = 'authenticated');

-- Políticas para: item_links
create policy "item_links_select_authenticated"
  on public.item_links for select
  using (auth.role() = 'authenticated');

create policy "item_links_insert_authenticated"
  on public.item_links for insert
  with check (auth.role() = 'authenticated');

create policy "item_links_update_authenticated"
  on public.item_links for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "item_links_delete_authenticated"
  on public.item_links for delete
  using (auth.role() = 'authenticated');

-- Políticas para: budget_movements
create policy "budget_movements_select_authenticated"
  on public.budget_movements for select
  using (auth.role() = 'authenticated');

create policy "budget_movements_insert_authenticated"
  on public.budget_movements for insert
  with check (auth.role() = 'authenticated');

create policy "budget_movements_update_authenticated"
  on public.budget_movements for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "budget_movements_delete_authenticated"
  on public.budget_movements for delete
  using (auth.role() = 'authenticated');
