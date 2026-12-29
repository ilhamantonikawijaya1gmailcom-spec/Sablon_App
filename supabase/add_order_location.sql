-- ============================================================================
-- Rill Sablon — Tambah kolom lokasi pengiriman (peta / react-native-maps)
-- Jalankan di Supabase Dashboard -> SQL Editor -> New query -> Run.
-- Aman dijalankan ulang (idempotent). WAJIB dijalankan sebelum app v1.2.0 dipakai.
-- ============================================================================

alter table public.orders
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;
