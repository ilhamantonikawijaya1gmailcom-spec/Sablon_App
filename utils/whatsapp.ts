import { Linking, Platform } from 'react-native';
import { shirtColorLabel } from '@/data/kaos';
import { STATUS_LABEL, type Order } from '@/types/order';

// Nomor WhatsApp admin/toko tujuan kiriman data pesanan.
// Atur lewat .env: EXPO_PUBLIC_ADMIN_WA_NUMBER=62812xxxxxxx (format internasional tanpa + / spasi).
export const ADMIN_WA_NUMBER = (process.env.EXPO_PUBLIC_ADMIN_WA_NUMBER || '6285172159377').replace(/\D/g, '');

// Normalisasi nomor HP Indonesia: 0812... / 812... / +62 812... -> 62812...
export function normalizeWaPhone(raw: string): string {
  let digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith('8')) digits = `62${digits}`;
  return digits;
}

function formatOrderDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Isi pesan WhatsApp berisi seluruh data pesanan yang dikirim ke admin toko.
// Tautan Google Maps untuk titik lokasi pengiriman (null bila pesanan tidak punya koordinat).
export function orderMapsUrl(order: Pick<Order, 'latitude' | 'longitude'>): string | null {
  const lat = order.latitude;
  const lng = order.longitude;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

export function buildOrderWhatsAppMessage(order: Order): string {
  const m = order.mockupData;
  const mapsUrl = orderMapsUrl(order);
  const coord =
    mapsUrl && typeof order.latitude === 'number' && typeof order.longitude === 'number'
      ? ` (${order.latitude.toFixed(6)}, ${order.longitude.toFixed(6)})`
      : '';
  const lines = [
    '*PESANAN BARU â€” SABLON APP*',
    `Order ID: ${order.id}`,
    `Tanggal: ${formatOrderDate(order.createdAt)}`,
    '',
    '*Data Pelanggan*',
    `Nama: ${order.customerName}`,
    `WhatsApp: ${order.phone}`,
    `Alamat: ${order.address || '-'}`,
    `Lokasi Peta: ${mapsUrl ? `${mapsUrl}${coord}` : '-'}`,
    `Catatan: ${order.notes || '-'}`,
    '',
    '*Detail Pesanan*',
    `Kaos: ${order.shirtModel} Â· ${shirtColorLabel(order.shirtColor)} Â· Size ${order.size}`,
    `Jumlah: ${order.quantity}`,
    `Desain: ${m.designName || 'Desain Studio Sablon'}`,
    `Tinta: ${m.inkLabel || '-'}${typeof m.opacity === 'number' ? ` Â· Kepekatan ${Math.round(m.opacity * 100)}%` : ''}`,
    `Status: ${STATUS_LABEL[order.status]}`,
    '',
    'Mohon dicek dan diproses. Terima kasih.',
  ];
  return lines.join('\n');
}

// Tautan wa.me (bisa dibuka aplikasi WhatsApp maupun WhatsApp Web).
export function buildWhatsAppUrl(phone: string, message: string): string {
  const number = normalizeWaPhone(phone);
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

// Buka WhatsApp dengan pesan siap kirim. Mengembalikan false bila gagal membuka.
export async function openWhatsApp(phone: string, message: string): Promise<boolean> {
  const url = buildWhatsAppUrl(phone, message);
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && typeof window.open === 'function') {
        // Tanpa fitur 'noopener' agar nilai kembalian bisa dipakai mendeteksi popup yang diblokir.
        const win = window.open(url, '_blank');
        if (!win) return false;
        try {
          win.opener = null;
        } catch {
          // abaikan bila browser melarang perubahan opener
        }
        return true;
      }
      return false;
    }
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

// Kirim data pesanan ke WhatsApp admin toko.
export function sendOrderToAdminWhatsApp(order: Order): Promise<boolean> {
  return openWhatsApp(ADMIN_WA_NUMBER, buildOrderWhatsAppMessage(order));
}

// Pesan ke pelanggan (dipakai admin dari dashboard).
export function buildCustomerChatMessage(order: Order): string {
  return [
    `Halo ${order.customerName}, ini dari Admin Sablon App.`,
    `Kami menghubungi terkait pesanan ${order.id} (${order.shirtModel} Â· ${shirtColorLabel(order.shirtColor)} Â· Size ${order.size} Â· x${order.quantity}).`,
    `Status saat ini: ${STATUS_LABEL[order.status]}.`,
    'Terima kasih.',
  ].join('\n');
}

export function contactCustomerWhatsApp(order: Order): Promise<boolean> {
  return openWhatsApp(order.phone, buildCustomerChatMessage(order));
}
