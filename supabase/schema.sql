-- Skema database Supabase untuk Sablon App.
-- Jalankan di Supabase Dashboard -> SQL Editor (atau lewat MCP Supabase).
-- Pesanan dari semua perangkat disimpan di public.orders + gambar di Storage bucket order-designs.

create sequence if not exists public.order_number_seq start with 1 increment by 1;

create table if not exists public.orders (
  id text primary key default ('#SB-' || lpad(nextval('public.order_number_seq')::text, 4, '0')),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text,
  customer_name text not null,
  phone text not null,
  address text not null default '',
  latitude double precision,
  longitude double precision,
  notes text not null default '',
  shirt_model text not null,
  shirt_color text not null,
  shirt_type text not null,
  size text not null,
  quantity integer not null default 1 check (quantity > 0),
  design_image text not null default '',
  mockup_uri text,
  mockup_data jsonb not null default '{}'::jsonb,
  status text not null default 'received'
    check (status in ('received', 'design_checked', 'printing', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Migrasi untuk database yang sudah ada sebelumnya (peta lokasi pengiriman).
alter table public.orders add column if not exists latitude double precision;
alter table public.orders add column if not exists longitude double precision;

create index if not exists orders_user_id_created_at_idx on public.orders (user_id, created_at desc);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

-- updated_at otomatis saat status diubah Admin.
create or replace function public.touch_orders_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at before update on public.orders
for each row execute function public.touch_orders_updated_at();

-- Cek peran admin dari app_metadata (sama dengan aturan RBAC di aplikasi).
create or replace function public.is_sablon_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;
revoke all on function public.is_sablon_admin() from public;
grant execute on function public.is_sablon_admin() to authenticated, anon;

-- RLS: pelanggan hanya melihat pesanannya sendiri; admin melihat & mengubah semua pesanan.
alter table public.orders enable row level security;

drop policy if exists "orders_select_own_or_admin" on public.orders;
create policy "orders_select_own_or_admin" on public.orders
for select to authenticated
using (user_id = auth.uid() or public.is_sablon_admin());

drop policy if exists "orders_insert_own" on public.orders;
create policy "orders_insert_own" on public.orders
for insert to authenticated
with check (user_id = auth.uid() and status = 'received');

drop policy if exists "orders_update_admin" on public.orders;
create policy "orders_update_admin" on public.orders
for update to authenticated
using (public.is_sablon_admin())
with check (public.is_sablon_admin());

-- Realtime: perubahan baris dikirim ke HP pelanggan (notifikasi) & Dashboard Admin.
alter table public.orders replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;

-- Storage gambar pratinjau pesanan (bucket publik agar bisa dimuat lintas perangkat).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('order-designs', 'order-designs', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "order_designs_insert_own_folder" on storage.objects;
create policy "order_designs_insert_own_folder" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'order-designs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "order_designs_read_public" on storage.objects;
create policy "order_designs_read_public" on storage.objects
for select to authenticated, anon
using (bucket_id = 'order-designs');

drop policy if exists "order_designs_admin_delete" on storage.objects;
create policy "order_designs_admin_delete" on storage.objects
for delete to authenticated
using (bucket_id = 'order-designs' and public.is_sablon_admin());
