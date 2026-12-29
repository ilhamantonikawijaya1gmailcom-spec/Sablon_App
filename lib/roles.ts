import type { User } from '@supabase/supabase-js';

export type UserRole = 'admin' | 'customer';

// Peran user diambil dari Supabase user metadata.
// - app_metadata.role : hanya bisa diubah lewat dashboard/server Supabase (paling aman, diprioritaskan).
// - user_metadata.role: diisi 'customer' saat pendaftaran di aplikasi.
// - Default: 'customer'.
export function getUserRole(user: User | null | undefined): UserRole {
  const app = (user?.app_metadata ?? {}) as Record<string, unknown>;
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const raw = String(app.role ?? meta.role ?? 'customer').trim().toLowerCase();
  return raw === 'admin' ? 'admin' : 'customer';
}

export function isAdmin(user: User | null | undefined): boolean {
  return getUserRole(user) === 'admin';
}
