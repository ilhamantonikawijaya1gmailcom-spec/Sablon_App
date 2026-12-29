import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import { OrderMockup } from '@/components/MockupViewer';
import OrderStatus from '@/components/OrderStatus';
import { shirtColorLabel } from '@/data/kaos';
import { getOrder } from '@/services/orderStorage';
import { Order } from '@/types/order';
import { C, s } from '@/utils/theme';
import { sendOrderToAdminWhatsApp } from '@/utils/whatsapp';

export default function OrderSuccessScreen() {
  const router = useRouter();
  const { id, wa } = useLocalSearchParams<{ id: string; wa?: string }>();
  const [o, setO] = useState<Order | null>(null);
  const [waMsg, setWaMsg] = useState('');
  const [waBusy, setWaBusy] = useState(false);
  useEffect(() => { getOrder(id).then(setO); }, [id]);
  if (!o) return <ScrollView style={s.screen} />;

  const resendWa = async () => {
    if (waBusy) return;
    setWaBusy(true);
    const ok = await sendOrderToAdminWhatsApp(o);
    setWaMsg(
      ok
        ? 'WhatsApp terbuka dengan data pesanan. Tekan kirim di WhatsApp untuk meneruskannya ke Admin.'
        : 'Gagal membuka WhatsApp. Pastikan WhatsApp atau browser tersedia di perangkat ini.',
    );
    setWaBusy(false);
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Text style={s.h1}>Pesanan Berhasil Dibuat</Text>
      <Text style={[s.h2, { marginTop: 8 }]}>Order ID: {o.id}</Text>
      <OrderStatus status={o.status} />
      <Text style={[s.sub, { marginVertical: 12 }]}>
        {o.shirtModel} · {shirtColorLabel(o.shirtColor)} · Size {o.size} · Qty {o.quantity}
      </Text>

      <View style={[s.card, { borderColor: wa === '1' ? '#25D366' : C.line }]}>
        <Text style={[s.txt, { fontWeight: '700' }]}>Kirim ke WhatsApp Admin</Text>
        <Text style={s.sub}>
          {wa === '1'
            ? 'Data pesanan sudah diteruskan ke WhatsApp Admin. Tekan kirim di WhatsApp bila belum terkirim.'
            : 'Data pesanan siap dikirim ke WhatsApp Admin. Tekan tombol di bawah untuk membuka WhatsApp.'}
        </Text>
        <Btn
          title={waBusy ? 'Membuka WhatsApp...' : 'Kirim ke WhatsApp Admin'}
          onPress={resendWa}
          disabled={waBusy}
        />
        {!!waMsg && <Text style={[s.sub, { marginTop: 8 }]}>{waMsg}</Text>}
      </View>

      <OrderMockup order={o} />
      <Link href={{ pathname: '/orders/[id]', params: { id: o.id } }} asChild>
        <Btn title="Lihat Detail Pesanan" />
      </Link>
      <Btn title="Lihat Semua Pesanan" ghost onPress={() => router.replace('/orders')} />
      <Btn title="Kembali ke Beranda" ghost onPress={() => router.replace('/')} />
    </ScrollView>
  );
}
