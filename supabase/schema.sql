-- Despensa: esquema de base de datos + RLS
-- Ejecutar en el SQL Editor de Supabase

create extension if not exists "pgcrypto";

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  quantity numeric not null default 1,
  unit text not null default 'ud',
  category text not null default 'otros',
  expiry_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  quantity numeric not null default 1,
  unit text not null default 'ud',
  category text not null default 'otros',
  is_checked boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.menus (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content jsonb not null,
  cooked_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.inventory_items enable row level security;
alter table public.shopping_items enable row level security;
alter table public.menus enable row level security;

create policy "own inventory" on public.inventory_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own shopping" on public.shopping_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own menus" on public.menus
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index inventory_items_user_idx on public.inventory_items (user_id);
create index shopping_items_user_idx on public.shopping_items (user_id);
create index menus_user_idx on public.menus (user_id);
