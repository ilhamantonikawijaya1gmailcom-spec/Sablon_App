import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import DisplayTitle from '@/components/DisplayTitle';
import EyebrowLabel from '@/components/EyebrowLabel';
import Loading from '@/components/Loading';
import { getOrderSideDesigns, OrderMockupList } from '@/components/MockupViewer';
import OrderStatus from '@/components/OrderStatus';
import Screen from '@/components/Screen';
import SpecList, { SpecRow } from '@/components/SpecList';
import { getLastDesignUploadError, getOrder } from '@/services/orderStorage';
import { Order } from '@/types/order';
import { C, F, S, s } from '@/utils/theme';

export default function OrderSuccessScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [o, setO] = useState<Order | null>(null);
  const [err, setErr] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    let active = true;
    getOrder(id)
      .then((order) => { if (active) { setO(order); setErr(''); } })
      .catch((e: unknown) => { if (active) setErr(e instanceof Error ? e.message : 'Gagal memuat pesanan.'); });
    return () => { active = false; };
  }, [id, reloadKey]);
  if (err) {
    return (
      <Screen>
        <EyebrowLabel style={st.eyebrow}>(04) — PESANAN TERKIRIM</EyebrowLabel>
        <DisplayTitle size="xl">Pesanan tersimpan.</DisplayTitle>
        <Text style={[s.body, st.lead]}>Detail belum bisa dimuat: {err}</Text>
        <Btn title="Coba Lagi" onPress={() => { setErr(''); setReloadKey((k) => k + 1); }} />
        <Btn title="Lihat Semua Pesanan" ghost onPress={() => router.replace('/orders')} style={st.btnGhost} />
        <Btn title="Kembali ke Beranda" ghost onPress={() => router.replace('/')} style={st.btnGhost} />
      </Screen>
    );
  }
  if (!o) {
    return (
      <Screen>
        <Loading label="Memuat pesanan..." />
      </Screen>
    );
  }
  const sides = getOrderSideDesigns(o);
  const localOnly = sides.some(({ design }) => !/^https?:\/\//i.test(design.designImage));
  const uploadErr = getLastDesignUploadError();
  return (
    <Screen>
      <EyebrowLabel style={st.eyebrow}>(04) — PESANAN TERKIRIM</EyebrowLabel>
      <DisplayTitle size="xl">Terima kasih.</DisplayTitle>
      <Text style={[s.body, st.lead]}>
        Pesananmu sudah masuk antrean. Admin akan memeriksa desain lalu memproses sablon.
      </Text>

      <View style={st.idBlock}>
        <Text style={s.label}>Order ID</Text>
        <Text selectable style={st.idVal}>{o.id}</Text>
      </View>

      <OrderMockupList order={o} />

      {localOnly && (
        <Text style={[s.sub, st.uploadWarn]}>
          Catatan: gambar desain gagal terunggah ke server sehingga hanya tampil di perangkat ini.
          {uploadErr ? ` (${uploadErr})` : ''}
        </Text>
      )}

      <SpecList style={st.specs}>
        <SpecRow label="Status" value={<OrderStatus status={o.status} />} />
        <SpecRow label="Model" value={o.shirtModel} />
        <SpecRow label="Sisi" value={sides.length === 2 ? 'Depan & Belakang' : sides[0]?.side === 'back' ? 'Belakang' : 'Depan'} />
        <SpecRow label="Ukuran" value={o.size} />
        <SpecRow label="Jumlah" value={`${o.quantity} pcs`} last />
      </SpecList>

      <Link href={{ pathname: '/orders/[id]', params: { id: o.id } }} asChild>
        <Btn title="Lacak Pesanan →" style={st.btn} />
      </Link>
      <Btn title="Lihat Semua Pesanan" ghost onPress={() => router.replace('/orders')} style={st.btnGhost} />
      <Btn title="Kembali ke Beranda" ghost onPress={() => router.replace('/')} style={st.btnGhost} />
    </Screen>
  );
}

const st = StyleSheet.create({
  eyebrow: { marginTop: S.lg },
  lead: { color: C.muted, marginTop: S.sm, marginBottom: S.xxl },
  idBlock: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.lineLight,
    paddingVertical: 14,
    marginBottom: S.lg,
  },
  idVal: { fontFamily: F.monoMedium, fontSize: 15, color: C.ink, marginTop: 4 },
  uploadWarn: { color: C.warning, marginTop: S.md },
  specs: { marginTop: S.xl },
  btn: { marginTop: S.xxl },
  btnGhost: { marginTop: S.sm },
});
