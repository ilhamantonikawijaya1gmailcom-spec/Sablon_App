import AsyncStorage from '@react-native-async-storage/async-storage';
import { cancelNotification } from '@/lib/notificationService';
import { getReminders } from '@/services/notificationStorage';

// Key AsyncStorage milik aplikasi (favorit, token push, pengingat; 'sablon_orders_v1' = sisa pesanan
// lokal versi lama sebelum pindah ke Supabase, ikut dibersihkan).
export const LOCAL_DATA_KEYS = [
  'sablon_orders_v1',
  'sablon_favorite_shirts_v1',
  'sablon_push_token_v1',
  'sablon_order_reminders_v1',
];

// Menghapus semua data lokal di perangkat: pesanan, favorit, pengingat (+ jadwal notifikasinya), token push.
// Akun & sesi login Supabase tidak disentuh (untuk logout pakai tombol KELUAR).
export async function resetLocalData(): Promise<void> {
  try {
    const reminders = await getReminders();
    await Promise.all(reminders.map((r) => cancelNotification(r.notificationId).catch(() => {})));
  } catch {
    // gagal membatalkan notifikasi tidak boleh menggagalkan reset data
  }
  await AsyncStorage.multiRemove(LOCAL_DATA_KEYS);
}
