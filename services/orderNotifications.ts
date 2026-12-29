import {
  cancelNotification,
  ensureNotificationPermission,
  hasNotificationPermission,
  scheduleDailyReminder,
  sendLocalNotification,
  sendRemotePushAsync,
} from '@/lib/notificationService';
import {
  getReminder,
  getReminders,
  getStoredPushToken,
  type OrderReminder,
  removeReminder,
  saveReminder,
} from '@/services/notificationStorage';
import { OrderStatus } from '@/types/order';

export const PICKUP_REMINDER_HOUR = 9;
export const PICKUP_REMINDER_MINUTE = 0;

const orderPayload = (orderId: string) => ({ screen: '/orders/[id]', orderId });

const STATUS_MESSAGE: Record<OrderStatus, { title: string; body: (id: string) => string }> = {
  received: {
    title: 'Pesanan Diterima',
    body: (id) => `Pesanan ${id} sudah kami terima dan menunggu pengecekan desain.`,
  },
  design_checked: {
    title: 'Pesanan Disetujui Admin',
    body: (id) => `Admin sudah mengiyakan desain pesanan ${id}. Pesanan lanjut ke proses sablon.`,
  },
  printing: {
    title: 'Pesanan Sedang Dicetak',
    body: (id) => `Pesanan ${id} sedang dalam proses sablon.`,
  },
  completed: {
    title: 'Pesanan Selesai — Siap Diambil',
    body: (id) => `Pesanan ${id} sudah selesai dan siap diambil di outlet Sablon App.`,
  },
};

export type OrderNotificationChannel = 'push' | 'local' | 'none';

// Konfirmasi instan ke pelanggan setelah pesanan dibuat. Izin diminta di sini juga
// (bukan hanya di beranda) agar notifikasi tetap muncul walau pengguna langsung memesan.
export async function notifyNewOrder(orderId: string): Promise<void> {
  if (!(await ensureNotificationPermission())) return;
  await sendLocalNotification({
    title: 'Pesanan Berhasil Dibuat',
    body: `Pesanan ${orderId} sudah masuk. Kami kabari saat Admin menyetujui desainnya.`,
    data: { ...orderPayload(orderId), type: 'new_order' },
  });
}

// Dipanggil di HP pelanggan saat Supabase Realtime mendeteksi status pesanan diubah Admin
// (mis. "Design Dicek" = admin sudah mengiyakan desain). Tidak memunculkan prompt izin;
// izin sudah diminta otomatis di beranda.
export async function notifyOrderUpdate(orderId: string, status: OrderStatus): Promise<boolean> {
  if (!(await hasNotificationPermission())) return false;
  if (status === 'completed') await ensurePickupReminder(orderId).catch(() => {});
  const msg = STATUS_MESSAGE[status];
  await sendLocalNotification({
    title: msg.title,
    body: msg.body(orderId),
    data: { ...orderPayload(orderId), type: 'order_status', status },
  });
  return true;
}

// Notifikasi di HP admin saat ada pesanan baru masuk dari HP pelanggan (Realtime INSERT).
export async function notifyAdminNewOrder(orderId: string, customerName: string, shirtModel: string): Promise<boolean> {
  if (!(await hasNotificationPermission())) return false;
  await sendLocalNotification({
    title: 'Pesanan Baru Masuk',
    body: `${customerName} memesan ${shirtModel} (${orderId}). Cek Dashboard Admin.`,
    data: { screen: '/admin', orderId, type: 'new_order_admin' },
  });
  return true;
}

// Dipanggil Admin saat status berubah (mis. menyetujui desain): kirim remote push bila
// perangkat sudah mendaftarkan token, jika tidak/gagal jatuh ke notifikasi lokal instan
// agar pelanggan tetap mendapat kabar "pesanan disetujui Admin".
export async function notifyOrderStatusChanged(
  orderId: string,
  status: OrderStatus,
): Promise<OrderNotificationChannel> {
  if (status === 'completed') await ensurePickupReminder(orderId);

  const msg = STATUS_MESSAGE[status];
  const content = {
    title: msg.title,
    body: msg.body(orderId),
    data: { ...orderPayload(orderId), type: 'order_status', status },
  };

  const token = await getStoredPushToken();
  if (token) {
    const sent = await sendRemotePushAsync(token, content);
    if (sent.ok) return 'push';
  }

  if (!(await ensureNotificationPermission())) return 'none';
  await sendLocalNotification(content);
  return 'local';
}

// Pengingat pengambilan harian (09.00) untuk pesanan yang sudah selesai; satu ID notifikasi per pesanan.
export async function ensurePickupReminder(
  orderId: string,
): Promise<{ ok: boolean; reminder?: OrderReminder; message: string }> {
  const existing = await getReminder(orderId);
  if (existing) {
    return { ok: true, reminder: existing, message: 'Pengingat pengambilan sudah aktif.' };
  }
  if (!(await ensureNotificationPermission())) {
    return { ok: false, message: 'Izin notifikasi ditolak. Aktifkan notifikasi untuk memakai pengingat.' };
  }
  try {
    const notificationId = await scheduleDailyReminder(PICKUP_REMINDER_HOUR, PICKUP_REMINDER_MINUTE, {
      title: 'Pengingat Pengambilan',
      body: `Pesanan ${orderId} sudah siap diambil di outlet Sablon App.`,
      data: { ...orderPayload(orderId), type: 'pickup_reminder' },
    });
    const reminder: OrderReminder = {
      orderId,
      notificationId,
      kind: 'pickup',
      createdAt: new Date().toISOString(),
    };
    await saveReminder(reminder);
    return { ok: true, reminder, message: 'Pengingat pengambilan harian pukul 09.00 diaktifkan.' };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    return { ok: false, message: `Gagal menjadwalkan pengingat: ${reason}` };
  }
}

export async function cancelPickupReminder(orderId: string): Promise<boolean> {
  const existing = await getReminder(orderId);
  if (!existing) return false;
  await cancelNotification(existing.notificationId);
  await removeReminder(orderId);
  return true;
}

export async function listPickupReminders(): Promise<OrderReminder[]> {
  return getReminders();
}
