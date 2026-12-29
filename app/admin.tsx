import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import DisplayTitle from '@/components/DisplayTitle';
import ErrorMessage from '@/components/ErrorMessage';
import Loading from '@/components/Loading';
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
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');
  // Memuat semua pesanan dari Supabase (RLS: hanya role admin yang boleh melihat semua).
  const load = useCallback(async () => {
    if (!admin) return;
    try {
      const list = await getOrders();
      setOrders(list);
      setErr('');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Gagal memuat pesanan.');
    } finally {
      setLoading(false);
    }
  }, [admin]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const refresh = useCallback(async () => {
    if (!admin) return;
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [admin, load]);
  const retry = () => { setLoading(true); setErr(''); load(); };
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
    const prev = orders;
    setErr('');
    // Optimistic UI: tampilkan perubahan status langsung, lalu kirim ke Supabase.
    setOrders((list) => list.map((x) => (x.id === o.id ? { ...x, status: next } : x)));
    try {
      await updateOrderStatus(o.id, next);
      try {
        await notifyOrderStatusChanged(o.id, next);
      } catch {
        // Notifikasi gagal tidak boleh menggagalkan perubahan status pesanan.
      }
    } catch (e) {
      setOrders(prev); // gagal → kembalikan tampilan semula
      setErr(e instanceof Error ? e.message : 'Gagal mengubah status pesanan.');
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
    <Screen
      refreshing={refreshing}
      onRefresh={refresh}
      header={<ScreenHeader eyebrow="(ADMIN)" title="Admin" back onBack={goBack} fallback="/akun" />}
    >
      <View style={st.stats}>
        {summary.map(({ st: statusKey, n }) => (
          <View key={statusKey} style={st.statCell}>
            <Text style={st.statNum}>{n}</Text>
            <Text style={s.label}>{STATUS_LABEL[statusKey].toUpperCase()}</Text>
          </View>
        ))}
      </View>

      <Text style={st.queueLabel}>Antrean Pesanan</Text>

      {loading && orders.length === 0 && <Loading label="Memuat antrean pesanan..." />}
      {!loading && !!err && orders.length === 0 && <ErrorMessage message={err} onRetry={retry} />}
      {!!err && orders.length > 0 && <Text style={[s.err, st.errInline]}>{err}</Text>}

      {!loading && !err && orders.length === 0 && (
        <View style={st.empty}>
          <DisplayTitle size="m">Belum ada pesanan masuk.</DisplayTitle>
        </View>
      )}

      {orders.map((o) => {
        const next = STATUS_FLOW[STATUS_FLOW.indexOf(o.status) + 1];
        return (
          <OrderCard key={o.id} order={o}>
            <View style={st.cardActions}>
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
              <Btn
                title="Lihat Detail & Lokasi →"
                ghost
                small
                onPress={() => router.push({ pathname: '/orders/[id]', params: { id: o.id } })}
                style={{ marginTop: 0, alignSelf: 'flex-start' }}
              />
            </View>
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
  errInline: { marginBottom: S.md },
  cardActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: S.md },
});
