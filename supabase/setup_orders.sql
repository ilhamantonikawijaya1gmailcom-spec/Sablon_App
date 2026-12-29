-- ============================================================================
-- Rill Sablon — Setup database pesanan (Modul 4: Supabase + Row Level Security)
-- Jalankan seluruh skrip ini di Supabase Dashboard -> SQL Editor -> New query -> Run.
-- Aman dijalankan ulang (idempotent).
-- ============================================================================

-- 1) Sequence nomor pesanan: #SB-0001, #SB-0002, ...
create sequence if not exists public.order_number_seq start with 1 increment by 1;

-- 2) Tabel pesanan
create table if not exists public.orders (
  id text primary key default ('#SB-' || lpad(nextval('public.order_number_seq')::text, 4, '0')),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  customer_name text not null,
  phone text not null,
  address text not null default '',
  notes text not null default '',
  shirt_model text not null,
  shirt_color text not null,
  shirt_type text not null,
  size text not null,
  quantity integer not null default 1 check (quantity > 0),
  design_image text not null default '',
  mockup_data jsonb not null,
  design_side text check (design_side in ('front', 'back')),
  designs jsonb,
  latitude double precision,
  longitude double precision,
  status text not null default 'received'
    check (status in ('received', 'design_checked', 'printing', 'completed')),
  created_at timestamptz not null default now()
);

-- Untuk database yang sudah dibuat sebelum fitur peta (v1.2.0):
alter table public.orders
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

create index if not exists orders_user_id_idx on public.orders (user_id);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

-- 3) Hak akses untuk user yang login (anon tidak mendapat akses)
grant select, insert, update on public.orders to authenticated;
grant usage, select on sequence public.order_number_seq to authenticated;

-- 4) RLS: pelanggan hanya akses pesanannya sendiri; admin boleh SELECT & UPDATE semua
alter table public.orders enable row level security;

-- Fungsi bantu: apakah user saat ini admin? Role dibaca dari JWT (app_metadata diutamakan, lalu user_metadata).
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(
    nullif(auth.jwt() -> 'app_metadata' ->> 'role', ''),
    nullif(auth.jwt() -> 'user_metadata' ->> 'role', ''),
    ''
  ) = 'admin';
$$;

grant execute on function public.is_admin() to authenticated;

drop policy if exists "orders_select_own_or_admin" on public.orders;
create policy "orders_select_own_or_admin"
  on public.orders for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "orders_insert_own" on public.orders;
create policy "orders_insert_own"
  on public.orders for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "orders_update_admin" on public.orders;
create policy "orders_update_admin"
  on public.orders for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5) Storage bucket publik "designs" untuk gambar desain (supaya HP admin bisa menampilkannya)
insert into storage.buckets (id, name, public)
values ('designs', 'designs', true)
on conflict (id) do update set public = true;

drop policy if exists "designs_read_public" on storage.objects;
create policy "designs_read_public"
  on storage.objects for select
  to public
  using (bucket_id = 'designs');

drop policy if exists "designs_insert_authenticated" on storage.objects;
create policy "designs_insert_authenticated"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'designs');
