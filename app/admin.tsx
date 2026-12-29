import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import OrderCard from '@/components/OrderCard';
import { useAuth } from '@/context/AuthContext';
import { notifyAdminNewOrder } from '@/services/orderNotifications';
import { getOrders, subscribeToAllOrders, updateOrderStatus } from '@/services/orderStorage';
import { Order, STATUS_FLOW, STATUS_LABEL } from '@/types/order';
import { s } from '@/utils/theme';
import { ADMIN_WA_NUMBER, contactCustomerWhatsApp, normalizeWaPhone } from '@/utils/whatsapp';

// Dashboard Admin (RBAC: hanya role admin yang boleh mengakses).
export default function AdminScreen() {
  const router = useRouter();
  const { isAdmin, email, displayName, signOut } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [waMsg, setWaMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const load = useCallback(() => {
    if (!isAdmin) return;
    getOrders().then(setOrders);
  }, [isAdmin]);
  useFocusEffect(load);

  // Realtime: pesanan baru dari HP pelanggan atau perubahan status langsung memperbarui dashboard
  // tanpa perlu kembali ke halaman/tarik refresh. Notifikasi lokal muncul saat ada pesanan baru.
  useEffect(() => {
    if (!isAdmin) return;
    const unsubscribe = subscribeToAllOrders((event) => {
      load();
      if (event.type === 'INSERT' && event.order) {
        const o = event.order;
        notifyAdminNewOrder(o.id, o.customerName, o.shirtModel).catch(() => {});
      }
    });
    return unsubscribe;
  }, [isAdmin, load]);

  // useMemo: ringkasan jumlah pesanan per status, hanya dihitung ulang saat `orders` berubah.
  const summary = useMemo(
    () => STATUS_FLOW.map((st) => ({ st, n: orders.filter((o) => o.status === st).length })),
    [orders],
  );

  // Penjaga tambahan di level layar (selain redirect di _layout): pengguna biasa tidak melihat isi dashboard.
  if (!isAdmin) {
    return (
      <ScrollView style={s.screen} contentContainerStyle={s.pad}>
        <Text style={s.h1}>Akses Ditolak</Text>
        <Text style={[s.sub, { marginTop: 8, marginBottom: 12 }]}>
          Halaman Dashboard Admin hanya untuk akun dengan peran Admin. Akun Anda masuk sebagai Pelanggan.
        </Text>
        <Btn title="Kembali ke Beranda" onPress={() => router.replace('/')} />
      </ScrollView>
    );
  }

  const advance = async (o: Order) => {
    const next = STATUS_FLOW[STATUS_FLOW.indexOf(o.status) + 1];
    if (!next) return;
    try {
      // Status disimpan ke database Supabase; pelanggan di HP lain menerima perubahan lewat Realtime
      // dan notifikasi lokal "Pesanan Disetujui Admin" / status terbaru di perangkatnya.
      await updateOrderStatus(o.id, next);
      load();
      setStatusMsg(
        `Status ${o.id} → ${STATUS_LABEL[next]}. Tersimpan di database; pelanggan menerima notifikasi otomatis di HP-nya.`,
      );
    } catch (err) {
      setStatusMsg(`Gagal mengubah status ${o.id}: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const contactCustomer = async (o: Order) => {
    const ok = await contactCustomerWhatsApp(o);
    setWaMsg(
      ok
        ? `WhatsApp untuk ${o.customerName} dibuka dengan pesan siap kirim.`
        : 'Gagal membuka WhatsApp. Periksa nomor pelanggan atau aplikasi WhatsApp.',
    );
  };

  const doSignOut = async () => {
    await signOut();
    router.replace('/(auth)/login');
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Text style={s.h1}>Dashboard Admin</Text>
      <Text style={[s.sub, { marginTop: 4 }]}>
        Masuk sebagai {displayName} ({email}) · Peran: Admin
      </Text>
      <Text style={[s.sub, { marginTop: 8, marginBottom: 8 }]}>
        Kelola seluruh pesanan pelanggan: ubah status, hubungi pelanggan via WhatsApp, dan kirim ulang data pesanan.
      </Text>

      <View style={[s.card, { marginTop: 6 }]}>
        <Text style={[s.txt, { fontWeight: '700' }]}>Ringkasan Pesanan ({orders.length})</Text>
        <Text style={s.sub}>{summary.map(({ st, n }) => `${STATUS_LABEL[st]}: ${n}`).join(' · ')}</Text>
        <Text style={[s.sub, { marginTop: 6 }]}>
          Nomor WhatsApp admin tujuan kiriman pesanan: {normalizeWaPhone(ADMIN_WA_NUMBER) || '-'}
        </Text>
      </View>

      {!!waMsg && <Text style={[s.sub, { marginBottom: 8 }]}>{waMsg}</Text>}
      {!!statusMsg && <Text style={[s.txt, { marginBottom: 8 }]}>{statusMsg}</Text>}
      {orders.length === 0 && <Text style={s.sub}>Belum ada pesanan masuk.</Text>}

      {orders.map((o) => {
        const next = STATUS_FLOW[STATUS_FLOW.indexOf(o.status) + 1];
        return (
          <OrderCard key={o.id} order={o} showOwner>
            {next ? (
              <Btn title={`Ubah Status → ${STATUS_LABEL[next]}`} onPress={() => advance(o)} />
            ) : (
              <Text style={[s.sub, { marginTop: 10 }]}>Pesanan selesai.</Text>
            )}
            <View style={[s.row, { marginTop: 8 }]}>
              <Btn title="WhatsApp Pelanggan" small ghost onPress={() => contactCustomer(o)} />
              <Btn
                title="Lihat Detail"
                small
                ghost
                onPress={() => router.push({ pathname: '/orders/[id]', params: { id: o.id } })}
              />
            </View>
          </OrderCard>
        );
      })}

      <Btn title="Kembali ke Beranda" ghost onPress={() => router.replace('/')} />
      <Btn title="Keluar" ghost onPress={doSignOut} />
    </ScrollView>
  );
}
