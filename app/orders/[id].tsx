import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import { OrderMockup } from '@/components/MockupViewer';
import { fmtDate } from '@/components/OrderCard';
import StatusTimeline from '@/components/StatusTimeline';
import { getReminder, type OrderReminder } from '@/services/notificationStorage';
import {
  cancelPickupReminder,
  ensurePickupReminder,
  PICKUP_REMINDER_HOUR,
  PICKUP_REMINDER_MINUTE,
} from '@/services/orderNotifications';
import { getOrder } from '@/services/orderStorage';
import { Order } from '@/types/order';
import { s } from '@/utils/theme';

const REMINDER_TIME = `${String(PICKUP_REMINDER_HOUR).padStart(2, '0')}.${String(PICKUP_REMINDER_MINUTE).padStart(2, '0')}`;

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [o, setO] = useState<Order | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [reminder, setReminder] = useState<OrderReminder | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getOrder(id).then((order) => { if (active) { setO(order); setLoaded(true); } });
      getReminder(id).then((r) => { if (active) setReminder(r); });
      return () => { active = false; };
    }, [id]),
  );

  const enableReminder = async () => {
    setBusy(true);
    try {
      const res = await ensurePickupReminder(id);
      setMsg(res.message);
      if (res.ok) setReminder(res.reminder ?? null);
    } finally {
      setBusy(false);
    }
  };

  const disableReminder = async () => {
    setBusy(true);
    try {
      const ok = await cancelPickupReminder(id);
      setReminder(null);
      setMsg(ok ? 'Pengingat pengambilan dibatalkan.' : 'Tidak ada pengingat aktif.');
    } catch {
      setMsg('Gagal membatalkan pengingat. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  if (!loaded) {
    return (
      <View style={[s.screen, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }
  if (!o) {
    return (
      <View style={[s.screen, s.pad]}>
        <Text style={s.h2}>Pesanan tidak ditemukan</Text>
        <Text style={s.sub}>Pesanan “{id}” tidak ada di perangkat ini.</Text>
        <Btn title="Lihat Semua Pesanan" onPress={() => router.replace('/orders')} />
      </View>
    );
  }
  const row = (k: string, v: string) => <Text style={s.txt}><Text style={{ color: '#9A9AA2' }}>{k}: </Text>{v || '-'}</Text>;
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <OrderMockup order={o} />
      <View style={[s.card, { marginTop: 14 }]}>
        {row('Order ID', o.id)}{row('Tanggal', fmtDate(o.createdAt))}{row('Customer', `${o.customerName} (${o.phone})`)}
        {row('Alamat', o.address)}{row('Model', o.shirtModel)}{row('Color', o.shirtColor)}
        {row('Size', o.size)}{row('Quantity', String(o.quantity))}{row('Notes', o.notes)}
        <Image source={{ uri: o.designImage }} style={{ width: 70, height: 70, marginTop: 8 }} resizeMode="contain" />
      </View>
      <Text style={s.h2}>Status</Text>
      <StatusTimeline status={o.status} />
      {o.status === 'completed' && (
        <>
          <Text style={s.h2}>Pengingat Pengambilan</Text>
          <View style={s.card}>
            {reminder ? (
              <>
                <Text style={s.txt}>Pengingat harian pukul {REMINDER_TIME} aktif.</Text>
                <Text style={s.sub}>
                  Kamu akan diingatkan tiap pagi sampai pengingat dibatalkan atau pesanan sudah diambil.
                </Text>
                <Btn
                  title={busy ? 'Membatalkan...' : 'Batalkan Pengingat'}
                  ghost
                  onPress={disableReminder}
                  disabled={busy}
                />
              </>
            ) : (
              <>
                <Text style={s.sub}>
                  Belum ada pengingat aktif. Aktifkan agar diingatkan tiap pagi pukul {REMINDER_TIME} untuk mengambil
                  pesanan ini.
                </Text>
                <Btn
                  title={busy ? 'Menyimpan...' : 'Aktifkan Pengingat Pengambilan'}
                  onPress={enableReminder}
                  disabled={busy}
                />
              </>
            )}
            {!!msg && <Text style={[s.txt, { marginTop: 8 }]}>{msg}</Text>}
          </View>
        </>
      )}
    </ScrollView>
  );
}
