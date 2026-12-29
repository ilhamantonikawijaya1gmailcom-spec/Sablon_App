import * as Clipboard from 'expo-clipboard';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState, useSyncExternalStore } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  ensureNotificationPermission,
  getLatestReceived,
  hasNotificationPermission,
  type PushRegistrationResult,
  registerForPushNotificationsAsync,
  subscribeReceived,
} from '@/lib/notificationService';
import { getStoredPushToken, setStoredPushToken, type OrderReminder } from '@/services/notificationStorage';
import { cancelPickupReminder, listPickupReminders } from '@/services/orderNotifications';
import { s } from '@/utils/theme';

const errorText = (err: unknown) => (err instanceof Error ? err.message : String(err));
const mono = { fontFamily: 'monospace' as const };

export default function NotificationSettingsScreen() {
  const { user } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [granted, setGranted] = useState<boolean | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [pushMsg, setPushMsg] = useState('');
  const [pushError, setPushError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reminders, setReminders] = useState<OrderReminder[]>([]);
  const [message, setMessage] = useState('');
  // Notifikasi yang masuk saat aplikasi terbuka dipublikasikan dari app/_layout.tsx ke store service.
  const lastReceived = useSyncExternalStore(subscribeReceived, getLatestReceived);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      hasNotificationPermission().then((v) => { if (active) setGranted(v); });
      getStoredPushToken().then((t) => { if (active) setToken(t); });
      listPickupReminders().then((r) => { if (active) setReminders(r); });
      return () => { active = false; };
    }, []),
  );

  const handleEnable = async () => {
    setBusy('enable');
    setPushMsg('');
    setPushError(false);
    try {
      const ok = await ensureNotificationPermission();
      setGranted(ok);
      if (!ok) {
        setPushError(true);
        setPushMsg('Izin notifikasi ditolak. Aktifkan notifikasi Sablon App lewat pengaturan perangkat.');
        return;
      }
      const result: PushRegistrationResult = await registerForPushNotificationsAsync();
      if (result.status !== 'granted' || !result.token) {
        setPushError(true);
        setPushMsg(result.message);
        return;
      }
      await setStoredPushToken(result.token);
      setToken(result.token);
      try {
        const { error } = await supabase.auth.updateUser({ data: { expo_push_token: result.token } });
        if (error) {
          setPushMsg(`Token tersimpan di perangkat. Gagal sinkron ke akun: ${error.message}`);
        } else {
          setPushMsg('Notifikasi push aktif. Update status pesanan akan dikirim ke perangkat ini.');
        }
      } catch (err) {
        setPushMsg(`Token tersimpan di perangkat. Gagal sinkron ke akun: ${errorText(err)}`);
      }
    } finally {
      setBusy(null);
    }
  };

  const handleCopyToken = async () => {
    if (!token) return;
    try {
      await Clipboard.setStringAsync(token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setPushError(true);
      setPushMsg(`Gagal menyalin token: ${errorText(err)}`);
    }
  };

  const handleCancelReminder = async (orderId: string) => {
    setBusy(`reminder:${orderId}`);
    try {
      const ok = await cancelPickupReminder(orderId);
      setReminders(await listPickupReminders());
      setMessage(ok ? `Pengingat untuk ${orderId} dibatalkan.` : 'Pengingat sudah tidak aktif.');
    } catch (err) {
      setMessage(`Gagal membatalkan pengingat: ${errorText(err)}`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Text style={s.h1}>Pengaturan Notifikasi</Text>
      <Text style={[s.sub, { marginTop: 4, marginBottom: 8 }]}>
        Atur notifikasi untuk update status pesanan dan pengingat pengambilan.
      </Text>

      <Text style={s.h2}>Notifikasi di Perangkat Ini</Text>
      <View style={s.card}>
        <Text style={s.txt}>
          Status: {granted === null ? 'Memeriksa...' : granted ? 'Aktif' : 'Belum aktif'}
        </Text>
        <Text style={s.sub}>
          Kamu akan menerima notifikasi saat Admin memperbarui status pesanan dan saat pesanan siap diambil.
        </Text>
        <Btn
          title={busy === 'enable' ? 'Memproses...' : granted ? 'Perbarui Token Push' : 'Aktifkan Notifikasi'}
          onPress={handleEnable}
          disabled={busy !== null}
        />
        {!!token && (
          <>
            <Text style={[s.sub, { marginTop: 12 }]}>Token push perangkat ini:</Text>
            <Text selectable style={[s.txt, mono, { marginTop: 4, backgroundColor: '#0F0F11', padding: 10, borderRadius: 8 }]}>
              {token}
            </Text>
            <Text style={[s.sub, { marginTop: 6 }]}>Terdaftar untuk akun: {user?.email ?? '-'}</Text>
            <Btn
              title={copied ? 'Tersalin!' : 'Salin Token'}
              ghost
              small
              onPress={handleCopyToken}
              disabled={busy !== null}
            />
          </>
        )}
        {!!pushMsg && (
          <Text style={[s.txt, { marginTop: 10 }, pushError ? { color: '#FF6B6B' } : null]}>{pushMsg}</Text>
        )}
        <Text style={[s.sub, { marginTop: 10, fontSize: 12 }]}>
          Catatan: di Android, token & push jarak jauh butuh development build (Expo Go tidak mendukung sejak SDK 53).
        </Text>
      </View>

      <Text style={s.h2}>Pengingat Pengambilan Aktif</Text>
      <View style={s.card}>
        {reminders.length === 0 ? (
          <Text style={s.sub}>
            Belum ada pengingat. Pengingat harian pukul 09.00 otomatis dibuat saat Admin menandai pesanan selesai,
            dan bisa dibatalkan dari sini atau dari halaman Detail Pesanan.
          </Text>
        ) : (
          reminders.map((r) => (
            <View
              key={r.orderId}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 8 }}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.txt}>{r.orderId}</Text>
                <Text style={s.sub}>Pengingat harian · 09.00</Text>
              </View>
              <Btn
                title={busy === `reminder:${r.orderId}` ? '...' : 'Batalkan'}
                small
                ghost
                onPress={() => handleCancelReminder(r.orderId)}
                disabled={busy !== null}
              />
            </View>
          ))
        )}
        {!!message && <Text style={[s.txt, { marginTop: 6 }]}>{message}</Text>}
      </View>

      <Text style={s.h2}>Notifikasi Terakhir Diterima</Text>
      <View style={s.card}>
        {lastReceived ? (
          <>
            <Text style={s.txt}>Judul: {lastReceived.title ?? '-'}</Text>
            <Text style={s.txt}>Isi: {lastReceived.body ?? '-'}</Text>
            <Text style={[s.sub, mono, { marginTop: 4 }]}>Data: {JSON.stringify(lastReceived.data)}</Text>
          </>
        ) : (
          <Text style={s.sub}>Belum ada notifikasi yang masuk saat aplikasi terbuka.</Text>
        )}
      </View>
    </ScrollView>
  );
}
