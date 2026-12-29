import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Image, Linking, StyleSheet, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import DisplayTitle from '@/components/DisplayTitle';
import ErrorMessage from '@/components/ErrorMessage';
import Loading from '@/components/Loading';
import LocationPreview from '@/components/LocationPreview';
import { getOrderSideDesigns, OrderMockupList } from '@/components/MockupViewer';
import { fmtDate } from '@/components/OrderCard';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import SpecList, { SpecRow } from '@/components/SpecList';
import StatusTimeline from '@/components/StatusTimeline';
import { getReminder, type OrderReminder } from '@/services/notificationStorage';
import {
  cancelPickupReminder,
  ensurePickupReminder,
  PICKUP_REMINDER_HOUR,
  PICKUP_REMINDER_MINUTE,
} from '@/services/orderNotifications';
import { colorLabel } from '@/data/shirtColors';
import { getLastDesignUploadError, getOrder } from '@/services/orderStorage';
import { Order } from '@/types/order';
import { gmapsUrl, hasCoords } from '@/utils/maps';
import { C, F, R, S, s } from '@/utils/theme';

const REMINDER_TIME = `${String(PICKUP_REMINDER_HOUR).padStart(2, '0')}.${String(PICKUP_REMINDER_MINUTE).padStart(2, '0')}`;

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [o, setO] = useState<Order | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [reminder, setReminder] = useState<OrderReminder | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const order = await getOrder(id);
      setO(order);
      setError('');
    } catch (e) {
      setO(null);
      setError(e instanceof Error ? e.message : 'Gagal memuat pesanan.');
    } finally {
      setLoaded(true);
    }
    getReminder(id).then(setReminder).catch(() => {});
  }, [id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const retry = () => { setLoaded(false); setError(''); load(); };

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

  const header = <ScreenHeader eyebrow="DETAIL PESANAN" back fallback="/orders" />;

  if (!loaded) {
    return (
      <Screen header={header}>
        <Loading label="Memuat pesanan..." />
      </Screen>
    );
  }
  if (error) {
    return (
      <Screen header={header}>
        <ErrorMessage message={error} onRetry={retry} />
        <Btn title="← Kembali" ghost onPress={() => router.replace('/orders')} style={{ marginTop: S.lg }} />
      </Screen>
    );
  }
  if (!o) {
    return (
      <Screen header={header}>
        <DisplayTitle size="m">Pesanan tidak ditemukan</DisplayTitle>
        <Text style={[s.sub, { marginTop: S.sm, marginBottom: S.xxl }]}>
          Pesanan “{id}” tidak ditemukan atau bukan milik akun ini.
        </Text>
        <Btn title="Lihat Semua Pesanan" onPress={() => router.replace('/orders')} />
      </Screen>
    );
  }
  const sides = getOrderSideDesigns(o);
  const localOnly = sides.some(({ design }) => !/^https?:\/\//i.test(design.designImage));
  const uploadErr = getLastDesignUploadError();
  return (
    <Screen header={header}>
      <OrderMockupList order={o} />

      {localOnly && (
        <Text style={[s.sub, st.uploadWarn]}>
          Gambar desain tidak tersedia untuk perangkat lain (belum terunggah ke server).
          {uploadErr ? ` (${uploadErr})` : ''}
        </Text>
      )}

      <View style={st.titleBlock}>
        <DisplayTitle size="m">{o.shirtModel}</DisplayTitle>
        <Text selectable style={st.orderId}>{o.id}</Text>
      </View>

      <SpecList>
        <SpecRow label="Tanggal" value={fmtDate(o.createdAt)} />
        <SpecRow label="Customer" value={`${o.customerName} (${o.phone})`} />
        <SpecRow label="Alamat" value={o.address || '-'} />
        <SpecRow label="Model" value={o.shirtModel} />
        <SpecRow label="Color" value={colorLabel(o.shirtColor)} />
        <SpecRow label="Sisi" value={sides.length === 2 ? 'Depan & Belakang' : sides[0]?.side === 'back' ? 'Belakang' : 'Depan'} />
        <SpecRow label="Size" value={o.size} />
        <SpecRow label="Quantity" value={String(o.quantity)} />
        <SpecRow label="Notes" value={o.notes || '-'} />
        <SpecRow
          label="Desain"
          value={
            <View style={st.designsRow}>
              {sides.map(({ side, design }) => (
                <View key={side} style={st.designItem}>
                  <Image
                    source={{ uri: design.designImage }}
                    style={st.design}
                    resizeMode="contain"
                  />
                  <Text style={st.designLabel}>{side === 'back' ? 'BELAKANG' : 'DEPAN'}</Text>
                </View>
              ))}
            </View>
          }
          last
        />
      </SpecList>

      {hasCoords(o) && (
        <>
          <Text style={st.sectionLabel}>Lokasi Pengiriman</Text>
          <LocationPreview value={{ latitude: o.latitude, longitude: o.longitude }} />
          <Btn
            title="Buka di Google Maps"
            ghost
            onPress={() => { Linking.openURL(gmapsUrl(o.latitude, o.longitude)).catch(() => {}); }}
            style={{ marginTop: S.md }}
          />
        </>
      )}

      <Text style={st.sectionLabel}>Status</Text>
      <StatusTimeline status={o.status} />

      {o.status === 'completed' && (
        <View style={st.reminder}>
          <Text style={st.sectionLabel}>Pengingat Pengambilan</Text>
          {reminder ? (
            <>
              <Text style={s.txt}>Pengingat harian pukul {REMINDER_TIME} aktif.</Text>
              <Text style={[s.sub, st.reminderBody]}>
                Kamu akan diingatkan tiap pagi sampai pengingat dibatalkan atau pesanan sudah diambil.
              </Text>
              <Btn
                title={busy ? 'Membatalkan...' : 'Batalkan Pengingat'}
                ghost
                onPress={disableReminder}
                disabled={busy}
                style={{ marginTop: S.lg }}
              />
            </>
          ) : (
            <>
              <Text style={[s.sub, st.reminderBody]}>
                Belum ada pengingat aktif. Aktifkan agar diingatkan tiap pagi pukul {REMINDER_TIME} untuk mengambil
                pesanan ini.
              </Text>
              <Btn
                title={busy ? 'Menyimpan...' : 'Aktifkan Pengingat Pengambilan'}
                onPress={enableReminder}
                disabled={busy}
                style={{ marginTop: S.lg }}
              />
            </>
          )}
          {!!msg && <Text style={[s.txt, { marginTop: S.md }]}>{msg}</Text>}
        </View>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  uploadWarn: { color: C.warning, marginTop: S.md },
  titleBlock: { marginTop: S.xl, marginBottom: S.lg },
  orderId: {
    fontFamily: F.mono,
    fontSize: 12,
    color: C.muted,
    marginTop: 6,
  },
  designsRow: { flexDirection: 'row', gap: 12 },
  designItem: { alignItems: 'center' },
  design: {
    width: 72,
    height: 72,
    backgroundColor: C.paperAlt,
    borderRadius: R.media,
  },
  designLabel: {
    fontFamily: F.mono,
    fontSize: 9,
    letterSpacing: 1,
    color: C.muted,
    marginTop: 4,
  },
  sectionLabel: { ...s.label, marginTop: S.xxl, marginBottom: S.md },
  reminder: {
    marginTop: S.lg,
    borderWidth: 1,
    borderColor: C.lineLight,
    borderRadius: R.media,
    padding: S.lg,
  },
  reminderBody: { marginTop: 6 },
});
