import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

// Peran pengguna untuk kontrol akses berbasis peran (RBAC).
// - admin    : pengelola pesanan (dashboard admin, ubah status, lihat semua pesanan).
// - customer : pelanggan (buat desain, pesan kaos, melihat pesanan miliknya sendiri).
export type UserRole = 'admin' | 'customer';

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: 'Admin',
  customer: 'Pelanggan',
};

// Peran admin HANYA dibaca dari app_metadata.role (hanya bisa diubah lewat dashboard
// Supabase / service role). user_metadata.role sengaja tidak dipakai karena bisa diubah
// sendiri oleh pengguna lewat supabase.auth.updateUser(), sehingga rawan eskalasi hak akses.
export function resolveUserRole(user: User | null | undefined): UserRole {
  if (!user) return 'customer';
  const appRole = (user.app_metadata as { role?: unknown } | undefined)?.role;
  return appRole === 'admin' ? 'admin' : 'customer';
}

export function userDisplayName(user: User | null | undefined): string {
  if (!user) return '';
  const full = (user.user_metadata as { full_name?: unknown } | undefined)?.full_name;
  if (typeof full === 'string' && full.trim()) return full.trim();
  const prefix = user.email ? user.email.split('@')[0] : '';
  return prefix || 'Pengguna';
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  role: UserRole | null;
  isAdmin: boolean;
  displayName: string;
  email: string;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isLoading: true,
  isAuthenticated: false,
  role: null,
  isAdmin: false,
  displayName: '',
  email: '',
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // 1. Rehidrasi sesi dari SecureStore saat aplikasi pertama kali dibuka
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('[AuthContext] Cek sesi awal:', session ? `Aktif (${session.user.email})` : 'Kosong');
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    // 2. Real-time Session Subscription
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('[AuthContext] Event Real-time:', event, '| User:', session?.user?.email ?? 'null');
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const value = useMemo<AuthContextType>(() => {
    const role = user ? resolveUserRole(user) : null;
    return {
      user,
      session,
      isLoading,
      isAuthenticated: !!user,
      role,
      isAdmin: role === 'admin',
      displayName: userDisplayName(user),
      email: user?.email ?? '',
      signOut,
    };
  }, [user, session, isLoading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
