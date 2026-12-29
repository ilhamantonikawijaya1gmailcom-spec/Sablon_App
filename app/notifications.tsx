import * as Clipboard from 'expo-clipboard';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState, useSyncExternalStore } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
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
import { C, F, R, S, s } from '@/utils/theme';

const errorText = (err: unknown) => (err instanceof Error ? err.message : String(err));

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
        setPushMsg('Izin notifikasi ditolak. Aktifkan notifikasi Rill Sablon lewat pengaturan perangkat.');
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
    <Screen header={<ScreenHeader eyebrow="(SETTINGS)" title="Notifikasi" back fallback="/akun" />}>
      <Text style={[s.sub, st.lead]}>
        Atur notifikasi untuk update status pesanan dan pengingat pengambilan.
      </Text>

      <Text style={st.blockLabel}>Notifikasi di Perangkat Ini</Text>
      <View style={st.block}>
        <View style={st.statusRow}>
          <Text style={s.label}>Status</Text>
          <Text style={st.statusVal}>{granted === null ? 'Memeriksa...' : granted ? 'Aktif' : 'Belum aktif'}</Text>
        </View>
        <Text style={[s.sub, st.bodyTxt]}>
          Kamu akan menerima notifikasi saat Admin memperbarui status pesanan dan saat pesanan siap diambil.
        </Text>
        <Btn
          title={busy === 'enable' ? 'Memproses...' : granted ? 'Perbarui Token Push' : 'Aktifkan Notifikasi'}
          onPress={handleEnable}
          disabled={busy !== null}
          style={{ marginTop: S.lg }}
        />
        {!!token && (
          <>
            <Text style={[s.label, st.tokenLabel]}>Token push perangkat ini</Text>
            <Text selectable style={st.token}>{token}</Text>
            <Text style={[s.sub, st.metaTxt]}>Terdaftar untuk akun: {user?.email ?? '-'}</Text>
            <Btn
              title={copied ? 'Tersalin!' : 'Salin Token'}
              ghost
              small
              onPress={handleCopyToken}
              disabled={busy !== null}
              style={{ marginTop: S.md, alignSelf: 'flex-start' }}
            />
          </>
        )}
        {!!pushMsg && (
          <Text style={[s.txt, st.pushMsg, pushError ? { color: C.accent } : null]}>{pushMsg}</Text>
        )}
        <Text style={[s.sub, st.note]}>
          Catatan: di Android, token & push jarak jauh butuh development build (Expo Go tidak mendukung sejak SDK 53).
        </Text>
      </View>

      <Text style={st.blockLabel}>Pengingat Pengambilan Aktif</Text>
      <View style={st.block}>
        {reminders.length === 0 ? (
          <Text style={s.sub}>
            Belum ada pengingat. Pengingat harian pukul 09.00 otomatis dibuat saat Admin menandai pesanan selesai,
            dan bisa dibatalkan dari sini atau dari halaman Detail Pesanan.
          </Text>
        ) : (
          reminders.map((r, i) => (
            <View key={r.orderId} style={[st.remRow, i < reminders.length - 1 && st.remRowBorder]}>
              <View style={{ flex: 1 }}>
                <Text style={st.remId}>{r.orderId}</Text>
                <Text style={s.sub}>Pengingat harian · 09.00</Text>
              </View>
              <Btn
                title={busy === `reminder:${r.orderId}` ? '...' : 'Batalkan'}
                small
                ghost
                onPress={() => handleCancelReminder(r.orderId)}
                disabled={busy !== null}
                style={{ marginTop: 0 }}
              />
            </View>
          ))
        )}
        {!!message && <Text style={[s.txt, st.msg]}>{message}</Text>}
      </View>

      <Text style={st.blockLabel}>Notifikasi Terakhir Diterima</Text>
      <View style={st.block}>
        {lastReceived ? (
          <>
            <Text style={s.label}>Judul</Text>
            <Text style={[s.txt, st.fieldVal]}>{lastReceived.title ?? '-'}</Text>
            <Text style={[s.label, st.fieldLabel]}>Isi</Text>
            <Text style={[s.txt, st.fieldVal]}>{lastReceived.body ?? '-'}</Text>
            <Text style={[s.label, st.fieldLabel]}>Data</Text>
            <Text selectable style={[s.monoMuted, st.fieldVal]}>{JSON.stringify(lastReceived.data)}</Text>
          </>
        ) : (
          <Text style={s.sub}>Belum ada notifikasi yang masuk saat aplikasi terbuka.</Text>
        )}
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  lead: { marginBottom: S.lg },
  blockLabel: { ...s.label, marginTop: S.xl, marginBottom: S.sm },
  block: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.lineLight,
    paddingVertical: S.lg,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: S.md,
  },
  statusVal: { fontFamily: F.monoMedium, fontSize: 12, letterSpacing: 0.5, color: C.ink },
  bodyTxt: { lineHeight: 20 },
  tokenLabel: { marginTop: S.xl, marginBottom: S.sm },
  token: {
    fontFamily: F.mono,
    fontSize: 11,
    lineHeight: 17,
    color: C.ink,
    backgroundColor: C.paperAlt,
    borderWidth: 1,
    borderColor: C.lineLight,
    borderRadius: R.media,
    padding: 12,
  },
  metaTxt: { marginTop: S.sm },
  pushMsg: { marginTop: S.md },
  note: { marginTop: S.md, fontSize: 12 },
  remRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: S.sm,
  },
  remRowBorder: { borderBottomWidth: 1, borderBottomColor: C.lineLight },
  remId: { fontFamily: F.monoMedium, fontSize: 12, color: C.ink },
  msg: { marginTop: S.md },
  fieldLabel: { marginTop: S.md },
  fieldVal: { marginTop: 4 },
});
