import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import DisplayTitle from '@/components/DisplayTitle';
import OrderCard from '@/components/OrderCard';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { useAuth } from '@/context/AuthContext';
import { isAdmin } from '@/lib/roles';
import { notifyOrderStatusChanged } from '@/services/orderNotifications';
import { getOrders, updateOrderStatus } from '@/services/orderStorage';
import { Order, STATUS_FLOW, STATUS_LABEL } from '@/types/order';
import { C, F, S, s } from '@/utils/theme';

export default function AdminScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const admin = isAdmin(user); // role-based access control: hanya user ber-role "admin"
  const [orders, setOrders] = useState<Order[]>([]);
  const load = useCallback(() => { if (admin) getOrders().then(setOrders); }, [admin]);
  useFocusEffect(load);
  // useMemo: ringkasan jumlah pesanan per status, hanya dihitung ulang saat `orders` berubah.
  const summary = useMemo(
    () => STATUS_FLOW.map((st) => ({ st, n: orders.filter((o) => o.status === st).length })),
    [orders],
  );
  // canGoBack: aman kalau halaman dibuka lewat deep link tanpa riwayat.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const advance = async (o: Order) => {
    const next = STATUS_FLOW[STATUS_FLOW.indexOf(o.status) + 1];
    if (!next) return;
    await updateOrderStatus(o.id, next);
    load();
    try {
      await notifyOrderStatusChanged(o.id, next);
    } catch {
      // Notifikasi gagal tidak boleh menggagalkan perubahan status pesanan.
    }
  };
  if (!admin) {
    return (
      <Screen header={<ScreenHeader eyebrow="(ADMIN)" title="Admin" back onBack={goBack} fallback="/akun" />}>
        <DisplayTitle size="m">Akses ditolak.</DisplayTitle>
        <Text style={[s.body, st.deny]}>
          Halaman ini hanya untuk admin. Akun kamu terdaftar sebagai pelanggan.
        </Text>
        <Btn title="← Kembali ke Akun" onPress={() => router.replace('/akun')} style={{ marginTop: S.xl }} />
      </Screen>
    );
  }
  return (
    <Screen header={<ScreenHeader eyebrow="(ADMIN)" title="Admin" back onBack={goBack} fallback="/akun" />}>
      <View style={st.stats}>
        {summary.map(({ st: statusKey, n }) => (
          <View key={statusKey} style={st.statCell}>
            <Text style={st.statNum}>{n}</Text>
            <Text style={s.label}>{STATUS_LABEL[statusKey].toUpperCase()}</Text>
          </View>
        ))}
      </View>

      <Text style={st.queueLabel}>Antrean Pesanan</Text>

      {orders.length === 0 && (
        <View style={st.empty}>
          <DisplayTitle size="m">Belum ada pesanan masuk.</DisplayTitle>
        </View>
      )}

      {orders.map((o) => {
        const next = STATUS_FLOW[STATUS_FLOW.indexOf(o.status) + 1];
        return (
          <OrderCard key={o.id} order={o}>
            {next
              ? (
                <Btn
                  title={`Ubah Status → ${STATUS_LABEL[next]}`}
                  small
                  onPress={() => advance(o)}
                  style={{ marginTop: 0, alignSelf: 'flex-start' }}
                />
              )
              : <Text style={s.sub}>Pesanan selesai.</Text>}
          </OrderCard>
        );
      })}
    </Screen>
  );
}

const st = StyleSheet.create({
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: S.xxxl,
  },
  statCell: {
    width: '50%',
    paddingVertical: S.xl,
    paddingRight: 12,
    borderTopWidth: 1,
    borderTopColor: C.lineLight,
  },
  statNum: {
    fontFamily: F.serif,
    fontSize: 40,
    lineHeight: 42,
    color: C.ink,
    marginBottom: 6,
  },
  queueLabel: { ...s.label, marginBottom: S.sm },
  empty: { paddingVertical: S.xxl, borderTopWidth: 1, borderTopColor: C.lineLight },
  deny: { color: C.muted, marginTop: S.sm },
});
