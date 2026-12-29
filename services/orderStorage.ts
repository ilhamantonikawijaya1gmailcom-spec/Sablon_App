import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';
import { MockupData, Order, OrderStatus } from '@/types/order';

// Pesanan disimpan di tabel public.orders (Supabase/PostgreSQL), bukan lagi AsyncStorage,
// agar pesanan dari HP pelanggan langsung terlihat di Dashboard Admin pada HP lain.
// Gambar pratinjau diunggah ke Storage bucket publik `order-designs` supaya bisa dimuat lintas perangkat.

const TABLE = 'orders';
const BUCKET = 'order-designs';

type OrderRow = {
  id: string;
  user_id: string;
  user_email: string | null;
  customer_name: string;
  phone: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
  shirt_model: string;
  shirt_color: string;
  shirt_type: string;
  size: string;
  quantity: number;
  design_image: string | null;
  mockup_uri: string | null;
  mockup_data: MockupData | null;
  status: OrderStatus;
  created_at: string;
};

const toOrder = (r: OrderRow): Order => ({
  id: r.id,
  customerName: r.customer_name,
  phone: r.phone,
  address: r.address ?? '',
  latitude: r.latitude ?? null,
  longitude: r.longitude ?? null,
  notes: r.notes ?? '',
  shirtModel: r.shirt_model,
  shirtColor: r.shirt_color as Order['shirtColor'],
  shirtType: r.shirt_type as Order['shirtType'],
  size: r.size as Order['size'],
  quantity: r.quantity,
  designImage: r.design_image ?? '',
  mockupUri: r.mockup_uri,
  mockupData: r.mockup_data ?? ({} as MockupData),
  status: r.status,
  createdAt: r.created_at,
  userId: r.user_id,
  userEmail: r.user_email ?? undefined,
});

function fail(action: string, error: { message?: string } | null): never {
  const msg = error?.message || 'kesalahan tidak diketahui';
  throw new Error(`Gagal ${action}: ${msg}`);
}

// --- Konversi gambar pratinjau menjadi byte untuk diunggah ke Supabase Storage ---

function decodeBase64(base64: string): Uint8Array {
  if (typeof atob === 'function') {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  // Cadangan sederhana bila atob tidak tersedia.
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = base64.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = chars.indexOf(clean[i]);
    const b = chars.indexOf(clean[i + 1]);
    const c = chars.indexOf(clean[i + 2]);
    const d = chars.indexOf(clean[i + 3]);
    out[p++] = (a << 2) | (b >> 4);
    if (c >= 0) out[p++] = ((b & 15) << 4) | (c >> 2);
    if (d >= 0) out[p++] = ((c & 3) << 6) | d;
  }
  return out.subarray(0, p);
}

function mimeFromUri(uri: string): string {
  const clean = uri.split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return 'image/png';
  if (clean.endsWith('.webp')) return 'image/webp';
  if (uri.startsWith('data:image/png')) return 'image/png';
  if (uri.startsWith('data:image/webp')) return 'image/webp';
  return 'image/jpeg';
}

async function uploadOrderPreview(userId: string, uri: string): Promise<string> {
  // Sudah berupa URL publik (mis. data dari server) -> pakai apa adanya.
  if (/^https?:\/\//i.test(uri)) return uri;
  let bytes: Uint8Array;
  let mime = mimeFromUri(uri);
  if (uri.startsWith('data:')) {
    const comma = uri.indexOf(',');
    const header = uri.slice(0, comma);
    const match = /^data:([^;,]+)/.exec(header);
    if (match) mime = match[1];
    bytes = decodeBase64(uri.slice(comma + 1));
  } else if (Platform.OS === 'web') {
    const res = await fetch(uri);
    bytes = new Uint8Array(await res.arrayBuffer());
  } else {
    const buf = await new File(uri).arrayBuffer();
    bytes = new Uint8Array(buf);
  }
  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: mime, upsert: false });
  if (error) fail('mengunggah gambar pesanan', error);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

// --- Operasi CRUD pesanan (langsung ke database Supabase) ---

// Admin melihat seluruh pesanan; pelanggan hanya pesanannya sendiri (dibatasi RLS juga).
export async function getOrders(): Promise<Order[]> {
  const { data, error } = await supabase.from(TABLE).select('*').order('created_at', { ascending: false });
  if (error) {
    console.warn('[orders] gagal memuat pesanan:', error.message);
    return [];
  }
  return ((data ?? []) as OrderRow[]).map(toOrder);
}

export async function createOrder(data: Omit<Order, 'id' | 'status' | 'createdAt'>): Promise<Order> {
  const { data: authData } = await supabase.auth.getUser();
  const userId = authData.user?.id ?? data.userId;
  if (!userId) throw new Error('Sesi login tidak ditemukan. Silakan masuk lagi.');
  const userEmail = authData.user?.email ?? data.userEmail ?? null;

  // Unggah pratinjau ke Storage supaya Admin di HP lain bisa melihat gambarnya.
  const imageUrl = data.designImage ? await uploadOrderPreview(userId, data.designImage) : '';
  const mockupUrl = data.mockupUri
    ? data.mockupUri === data.designImage
      ? imageUrl
      : await uploadOrderPreview(userId, data.mockupUri)
    : null;

  const row = {
    user_id: userId,
    user_email: userEmail,
    customer_name: data.customerName,
    phone: data.phone,
    address: data.address,
    latitude: data.latitude ?? null,
    longitude: data.longitude ?? null,
    notes: data.notes,
    shirt_model: data.shirtModel,
    shirt_color: data.shirtColor,
    shirt_type: data.shirtType,
    size: data.size,
    quantity: data.quantity,
    design_image: imageUrl,
    mockup_uri: mockupUrl,
    mockup_data: data.mockupData,
    status: 'received' as const,
  };
  // id (#SB-0001) dan created_at diisi otomatis oleh database (sequence + default now()).
  const { data: inserted, error } = await supabase.from(TABLE).insert(row).select('*').single();
  if (error) fail('menyimpan pesanan', error);
  return toOrder(inserted as OrderRow);
}

// Pesanan milik satu pelanggan (dipakai halaman "Pesanan Saya").
export async function getOrdersForUser(userId: string | undefined): Promise<Order[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) {
    console.warn('[orders] gagal memuat pesanan pelanggan:', error.message);
    return [];
  }
  return ((data ?? []) as OrderRow[]).map(toOrder);
}

export async function getOrder(id: string): Promise<Order | null> {
  if (!id) return null;
  const { data, error } = await supabase.from(TABLE).select('*').eq('id', id).maybeSingle();
  if (error) {
    console.warn('[orders] gagal memuat detail pesanan:', error.message);
    return null;
  }
  return data ? toOrder(data as OrderRow) : null;
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<void> {
  const { error } = await supabase.from(TABLE).update({ status }).eq('id', id);
  if (error) fail('memperbarui status pesanan', error);
}

// --- Supabase Realtime: sinkronisasi antar HP tanpa perlu refresh manual ---

export type OrderRealtimeEvent = {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  order: Order | null;
};

type PostgresChangePayload = {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: OrderRow | Record<string, never>;
  old: Partial<OrderRow> | Record<string, never>;
};

const toRealtimeOrder = (row: Partial<OrderRow> | null | undefined): Order | null => {
  if (!row || !row.id) return null;
  return toOrder(row as OrderRow);
};

// Berlangganan perubahan pesanan milik satu pelanggan (dipakai untuk notifikasi status dari Admin).
export function subscribeToUserOrders(
  userId: string,
  onChange: (event: OrderRealtimeEvent) => void,
): () => void {
  const channel = supabase
    .channel(`orders-user-${userId}-${Date.now()}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: TABLE, filter: `user_id=eq.${userId}` },
      (payload) => {
        const p = payload as unknown as PostgresChangePayload;
        const row = p.eventType === 'DELETE' ? p.old : p.new;
        onChange({ type: p.eventType, order: toRealtimeOrder(row) });
      },
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

// Berlangganan semua perubahan pesanan (dipakai Dashboard Admin agar pesanan baru langsung tampil).
export function subscribeToAllOrders(onChange: (event: OrderRealtimeEvent) => void): () => void {
  const channel = supabase
    .channel(`orders-admin-${Date.now()}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: TABLE },
      (payload) => {
        const p = payload as unknown as PostgresChangePayload;
        const row = p.eventType === 'DELETE' ? p.old : p.new;
        onChange({ type: p.eventType, order: toRealtimeOrder(row) });
      },
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
