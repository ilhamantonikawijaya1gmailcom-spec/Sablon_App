import * as Clipboard from 'expo-clipboard';
import React, { useState, useSyncExternalStore } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import {
  cancelNotification,
  ensureNotificationPermission,
  getLatestReceived,
  type PushRegistrationResult,
  registerForPushNotificationsAsync,
  scheduleDailyReminder,
  scheduleReminder,
  sendLocalNotification,
  subscribeReceived,
} from '@/lib/notificationService';
import { s } from '@/utils/theme';

type Busy = 'token' | 'instant' | 'schedule' | 'daily' | 'cancel' | null;

const errorText = (err: unknown) => (err instanceof Error ? err.message : String(err));
const mono = { fontFamily: 'monospace' as const };

export default function NotificationsScreen() {
  const [busy, setBusy] = useState<Busy>(null);
  const [push, setPush] = useState<PushRegistrationResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [localMessage, setLocalMessage] = useState('');
  const [scheduledId, setScheduledId] = useState<string | null>(null);
  const [dailyId, setDailyId] = useState<string | null>(null);
  // Listener notifikasi masuk (foreground) dipublikasikan dari app/_layout.tsx ke store service.
  const lastReceived = useSyncExternalStore(subscribeReceived, getLatestReceived);

  const handleRegister = async () => {
    setBusy('token');
    try {
      setPush(await registerForPushNotificationsAsync());
    } finally {
      setBusy(null);
    }
  };

  const handleCopyToken = async () => {
    if (!push?.token) return;
    try {
      await Clipboard.setStringAsync(push.token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setPush({ ...push, message: `Gagal menyalin token: ${errorText(err)}` });
    }
  };

  const handleInstant = async () => {
    setBusy('instant');
    try {
      if (!(await ensureNotificationPermission())) {
        setLocalMessage('Izin notifikasi ditolak. Aktifkan notifikasi Sablon App di pengaturan perangkat.');
        return;
      }
      await sendLocalNotification({
        title: 'Sablon App',
        body: 'Notifikasi lokal instan berhasil dikirim.',
        data: { screen: '/notifications' },
      });
      setLocalMessage('Notifikasi instan dikirim.');
    } catch (err) {
      setLocalMessage(`Gagal mengirim notifikasi: ${errorText(err)}`);
    } finally {
      setBusy(null);
    }
  };

  const handleSchedule = async () => {
    setBusy('schedule');
    try {
      if (!(await ensureNotificationPermission())) {
        setLocalMessage('Izin notifikasi ditolak. Aktifkan notifikasi Sablon App di pengaturan perangkat.');
        return;
      }
      const id = await scheduleReminder(10, {
        title: 'Pengingat Pesanan',
        body: 'Cek status pesananmu di Sablon App.',
        data: { screen: '/orders' },
      });
      setScheduledId(id);
      setLocalMessage('Pengingat 10 detik dijadwalkan. Tunggu sampai notifikasi muncul.');
    } catch (err) {
      setLocalMessage(`Gagal menjadwalkan pengingat: ${errorText(err)}`);
    } finally {
      setBusy(null);
    }
  };

  const handleDaily = async () => {
    setBusy('daily');
    try {
      if (!(await ensureNotificationPermission())) {
        setLocalMessage('Izin notifikasi ditolak. Aktifkan notifikasi Sablon App di pengaturan perangkat.');
        return;
      }
      // Ganti pengingat harian lama agar tidak menumpuk.
      if (dailyId) await cancelNotification(dailyId);
      const id = await scheduleDailyReminder(8, 0, {
        title: 'Pengingat Harian',
        body: 'Cek pesananmu di Sablon App hari ini.',
        data: { screen: '/orders' },
      });
      setDailyId(id);
      setLocalMessage('Pengingat harian pukul 08.00 dijadwalkan.');
    } catch (err) {
      setLocalMessage(`Gagal menjadwalkan pengingat harian: ${errorText(err)}`);
    } finally {
      setBusy(null);
    }
  };

  const handleCancel = async () => {
    setBusy('cancel');
    try {
      const ids = [scheduledId, dailyId].filter((v): v is string => !!v);
      if (ids.length === 0) {
        setLocalMessage('Belum ada pengingat terjadwal yang tersimpan.');
        return;
      }
      for (const id of ids) await cancelNotification(id);
      setScheduledId(null);
      setDailyId(null);
      setLocalMessage(`${ids.length} pengingat terjadwal dibatalkan.`);
    } catch (err) {
      setLocalMessage(`Gagal membatalkan pengingat: ${errorText(err)}`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Text style={s.h1}>Notifikasi</Text>
      <Text style={[s.sub, { marginTop: 4, marginBottom: 8 }]}>
        Demo push notification Modul 6: token perangkat, notifikasi lokal & terjadwal, dan perutean saat diketuk.
      </Text>

      <Text style={s.h2}>1. Token Push Perangkat</Text>
      <View style={s.card}>
        <Text style={s.sub}>
          Daftarkan perangkat untuk mendapatkan ExponentPushToken. Token ini dipakai untuk menguji push jarak jauh.
        </Text>
        {!!push?.token && (
          <Text selectable style={[s.txt, mono, { marginTop: 10, backgroundColor: '#0B0B0C', padding: 10, borderRadius: 8 }]}>
            {push.token}
          </Text>
        )}
        {!!push && (
          <Text style={[s.sub, { marginTop: 8 }, !push.token ? { color: '#FF6B6B' } : null]}>{push.message}</Text>
        )}
        <Btn
          title={busy === 'token' ? 'Memproses...' : push?.token ? 'Ambil Ulang Token Push' : 'Daftarkan & Ambil Token Push'}
          onPress={handleRegister}
          disabled={busy !== null}
        />
        {!!push?.token && (
          <Btn title={copied ? 'Tersalin!' : 'Salin Token'} ghost onPress={handleCopyToken} disabled={busy !== null} />
        )}
        <Text style={[s.sub, { marginTop: 10, fontSize: 12 }]}>
          Catatan: di Android, token & push jarak jauh butuh development build (Expo Go tidak mendukung sejak SDK 53).
        </Text>
      </View>

      <Text style={s.h2}>2. Notifikasi Lokal & Terjadwal</Text>
      <View style={s.card}>
        <Btn
          title={busy === 'instant' ? 'Mengirim...' : 'Kirim Notifikasi Instan'}
          onPress={handleInstant}
          disabled={busy !== null}
        />
        <Btn
          title={busy === 'schedule' ? 'Menjadwalkan...' : 'Jadwalkan Pengingat 10 Detik'}
          onPress={handleSchedule}
          disabled={busy !== null}
        />
        <Btn
          title={busy === 'daily' ? 'Menjadwalkan...' : 'Jadwalkan Pengingat Harian 08.00'}
          onPress={handleDaily}
          disabled={busy !== null}
        />
        <Btn
          title={busy === 'cancel' ? 'Membatalkan...' : 'Batalkan Pengingat Terjadwal'}
          ghost
          onPress={handleCancel}
          disabled={busy !== null}
        />
        {!!scheduledId && <Text style={[s.sub, mono, { marginTop: 10 }]}>ID pengingat 10 detik: {scheduledId}</Text>}
        {!!dailyId && <Text style={[s.sub, mono, { marginTop: 4 }]}>ID pengingat harian: {dailyId}</Text>}
        {!!localMessage && <Text style={[s.txt, { marginTop: 10 }]}>{localMessage}</Text>}
      </View>

      <Text style={s.h2}>3. Uji Push Jarak Jauh</Text>
      <View style={s.card}>
        <Text style={s.sub}>1. Salin token di atas.</Text>
        <Text style={s.sub}>2. Buka https://expo.dev/notifications di komputer.</Text>
        <Text style={s.sub}>3. Tempel token, isi judul/isi, lalu isi Data (JSON):</Text>
        <Text selectable style={[s.sub, mono, { marginTop: 6, color: '#fff', backgroundColor: '#0B0B0C', padding: 10, borderRadius: 8 }]}>
          {'{"screen": "/orders/[id]", "orderId": "#SB-0001"}'}
        </Text>
        <Text style={[s.sub, { marginTop: 8 }]}>
          Ketuk notifikasi yang masuk untuk langsung membuka Detail Pesanan.
        </Text>
      </View>

      <Text style={s.h2}>4. Notifikasi Terakhir Diterima (Foreground)</Text>
      <View style={s.card}>
        {lastReceived ? (
          <>
            <Text style={s.txt}>Judul: {lastReceived.title ?? '-'}</Text>
            <Text style={s.txt}>Isi: {lastReceived.body ?? '-'}</Text>
            <Text style={[s.sub, mono, { marginTop: 4 }]}>
              Data: {JSON.stringify(lastReceived.data)}
            </Text>
          </>
        ) : (
          <Text style={s.sub}>Belum ada notifikasi masuk saat aplikasi terbuka.</Text>
        )}
      </View>
    </ScrollView>
  );
}
