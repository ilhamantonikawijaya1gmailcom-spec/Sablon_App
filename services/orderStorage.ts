import { Platform } from 'react-native';
import { supabase } from '../lib/supabase';
import { Order, OrderSideDesign, OrderStatus } from '../types/order';

// Pesanan disimpan di tabel Supabase `orders` (cloud) supaya pelanggan & admin lintas perangkat
// melihat data yang sama. Akses diatur Row Level Security (lihat supabase/setup_orders.sql):
// pelanggan hanya baca/tulis pesanannya sendiri, admin boleh baca & ubah semua.
const TABLE = 'orders';
const BUCKET = 'designs';

type SideKey = 'front' | 'back';

type OrderRow = {
  id: string;
  customer_name: string;
  phone: string;
  address: string;
  notes: string;
  shirt_model: string;
  shirt_color: string;
  shirt_type: string;
  size: string;
  quantity: number;
  design_image: string;
  mockup_data: Order['mockupData'];
  design_side: string | null;
  designs: Partial<Record<SideKey, OrderSideDesign>> | null;
  latitude: number | null;
  longitude: number | null;
  status: string;
  created_at: string;
};

const fromRow = (row: OrderRow): Order => ({
  id: row.id,
  customerName: row.customer_name,
  phone: row.phone,
  address: row.address,
  notes: row.notes,
  shirtModel: row.shirt_model,
  shirtColor: row.shirt_color as Order['shirtColor'],
  shirtType: row.shirt_type as Order['shirtType'],
  size: row.size as Order['size'],
  quantity: row.quantity,
  designImage: row.design_image,
  mockupData: row.mockup_data,
  designSide: (row.design_side ?? undefined) as Order['designSide'],
  designs: row.designs ?? undefined,
  latitude: row.latitude ?? undefined,
  longitude: row.longitude ?? undefined,
  status: row.status as OrderStatus,
  createdAt: row.created_at,
});

const errText = (e: unknown) => (e instanceof Error ? e.message : 'Terjadi kesalahan tidak dikenal.');

const friendly = (e: unknown) => {
  const msg = errText(e);
  if (/fetch|network|failed to fetch|network request failed|load failed/i.test(msg)) {
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet.';
  }
  if (/row-level security|permission denied|not authorized|jwt|invalid api key/i.test(msg)) {
    return 'Akses ditolak. Pastikan kamu login dengan akun yang benar.';
  }
  return msg;
};

// --- Upload gambar desain ke Supabase Storage (best-effort) ---
const MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  jfif: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  heic: 'image/heic',
  heif: 'image/heif',
  avif: 'image/avif',
};

const extOf = (uri: string) => {
  const m = uri.split('?')[0].match(/\.([a-z0-9]+)$/i);
  const ext = (m ? m[1] : 'png').toLowerCase();
  return MIME[ext] ? ext : 'png';
};

// Error upload terakhir (untuk ditampilkan sebagai catatan di layar sukses/detail bila upload gagal).
let lastUploadError = '';
export const getLastDesignUploadError = () => lastUploadError;

// Mengembalikan URL publik Storage; jika gagal, kembalikan uri asli agar pesanan tetap tersimpan.
async function uploadDesignImage(uri: string, userId: string, side: SideKey): Promise<string> {
  if (!uri) return uri;
  if (/^https?:\/\//i.test(uri)) return uri; // sudah berupa URL publik
  const baseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
  if (!baseUrl) {
    lastUploadError = 'EXPO_PUBLIC_SUPABASE_URL kosong';
    return uri;
  }
  const ext = extOf(uri);
  const type = MIME[ext] ?? 'image/png';
  const path = `${userId}/${Date.now()}-${side}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const uploadUrl = `${baseUrl}/storage/v1/object/${BUCKET}/${path}`;
  const publicUrl = `${baseUrl}/storage/v1/object/public/${BUCKET}/${path}`;
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token ?? '';
  if (!token) {
    lastUploadError = 'Sesi login tidak ditemukan';
    return uri;
  }
  const headers = { Authorization: `Bearer ${token}`, 'x-upsert': 'true' };

  // 1) Native (Android/iOS): upload multipart memakai expo-file-system (andal untuk file://).
  if (Platform.OS !== 'web') {
    try {
      const FS = await import('expo-file-system/legacy');
      const res = await FS.uploadAsync(uploadUrl, uri, {
        httpMethod: 'POST',
        uploadType: FS.FileSystemUploadType.MULTIPART,
        fieldName: 'file',
        mimeType: type,
        headers,
      });
      if (res.status >= 200 && res.status < 300) return publicUrl;
      lastUploadError = `uploadAsync ${res.status}: ${(res.body || '').slice(0, 140)}`;
    } catch (e) {
      lastUploadError = `uploadAsync: ${e instanceof Error ? e.message : String(e)}`;
    }
  }

  // 2) Web: blob:/data: URL -> Blob. Native: cadangan FormData { uri, name, type }.
  try {
    const form = new FormData();
    if (/^(blob:|data:)/i.test(uri)) {
      const blob = await fetch(uri).then((r) => r.blob());
      form.append('file', blob, `design.${ext}`);
    } else {
      form.append('file', { uri, name: `design.${ext}`, type } as unknown as Blob);
    }
    const res = await fetch(uploadUrl, { method: 'POST', headers, body: form });
    if (res.ok) return publicUrl;
    const body = await res.text().catch(() => '');
    lastUploadError = `${lastUploadError ? `${lastUploadError} | ` : ''}fetch ${res.status}: ${body.slice(0, 140)}`;
  } catch (e) {
    lastUploadError = `${lastUploadError ? `${lastUploadError} | ` : ''}${e instanceof Error ? e.message : String(e)}`;
  }
  return uri;
}

// --- CRUD pesanan di Supabase ---
export async function getOrders(): Promise<Order[]> {
  try {
    // RLS yang menyaring: pelanggan hanya menerima pesanannya sendiri, admin menerima semua.
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data as OrderRow[]).map(fromRow);
  } catch (e) {
    throw new Error(friendly(e));
  }
}

export async function getOrder(id: string): Promise<Order | null> {
  try {
    const { data, error } = await supabase.from(TABLE).select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data ? fromRow(data as OrderRow) : null;
  } catch (e) {
    throw new Error(friendly(e));
  }
}

export type CreateOrderInput = Omit<Order, 'id' | 'status' | 'createdAt'>;

export async function createOrder(data: CreateOrderInput): Promise<Order> {
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    const user = authData.user;
    if (!user) throw new Error('Sesi login tidak ditemukan. Silakan login ulang.');

    // Upload gambar desain per sisi (paralel). Jika salah satu gagal, uri lokal tetap dipakai.
    let designs: Partial<Record<SideKey, OrderSideDesign>> | undefined;
    let designImage = data.designImage;
    if (data.designs) {
      const sides: SideKey[] = ['front', 'back'];
      const uploaded = await Promise.all(
        sides.map(async (side) => {
          const d = data.designs?.[side];
          if (!d) return null;
          const url = await uploadDesignImage(d.designImage, user.id, side);
          return [side, { ...d, designImage: url }] as const;
        }),
      );
      designs = {};
      for (const item of uploaded) {
        if (item) designs[item[0]] = item[1];
      }
      const primarySide: SideKey = data.designSide ?? (designs.front ? 'front' : 'back');
      designImage = designs[primarySide]?.designImage ?? designImage;
    } else {
      designImage = await uploadDesignImage(data.designImage, user.id, data.designSide ?? 'front');
    }

    const { data: inserted, error } = await supabase
      .from(TABLE)
      .insert({
        user_id: user.id,
        customer_name: data.customerName,
        phone: data.phone,
        address: data.address,
        notes: data.notes,
        shirt_model: data.shirtModel,
        shirt_color: data.shirtColor,
        shirt_type: data.shirtType,
        size: data.size,
        quantity: data.quantity,
        design_image: designImage,
        mockup_data: data.mockupData,
        design_side: data.designSide ?? null,
        designs: designs ?? null,
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
      })
      .select('*')
      .single();
    if (error) throw error;
    return fromRow(inserted as OrderRow);
  } catch (e) {
    throw new Error(friendly(e));
  }
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<void> {
  try {
    // RLS update hanya untuk admin; .select().single() membuat kegagalan (0 baris) jadi error.
    const { error } = await supabase.from(TABLE).update({ status }).eq('id', id).select('id').single();
    if (error) {
      if ((error as { code?: string }).code === 'PGRST116') {
        throw new Error('Pesanan tidak ditemukan atau akun ini bukan admin.');
      }
      throw error;
    }
  } catch (e) {
    throw new Error(friendly(e));
  }
}
