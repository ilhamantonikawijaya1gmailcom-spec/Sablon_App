import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Btn from '@/components/Btn';
import DisplayTitle from '@/components/DisplayTitle';
import ErrorMessage from '@/components/ErrorMessage';
import Loading from '@/components/Loading';
import OrderCard from '@/components/OrderCard';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { getOrders } from '@/services/orderStorage';
import { Order, OrderStatus, STATUS_FLOW, STATUS_LABEL } from '@/types/order';
import { C, F, S, s } from '@/utils/theme';

type InputRef = React.ComponentRef<typeof TextInput>;

export default function MyOrdersScreen() {
  const router = useRouter();
  // useLocalSearchParams: filter status dibaca dari URL, mis. /orders?status=printing
  const { status } = useLocalSearchParams<{ status?: string }>();
  const activeStatus = STATUS_FLOW.find((st) => st === status) ?? null;

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');           // isi kolom cari (berubah tiap ketikan)
  const [debounced, setDebounced] = useState('');   // kata kunci yang dipakai menyaring
  const searchRef = useRef<InputRef>(null);        // useRef: akses TextInput tanpa memicu re-render

  // Memuat pesanan dari Supabase (RLS: pelanggan hanya pesanannya sendiri, admin semua).
  const load = useCallback(async () => {
    try {
      const list = await getOrders();
      setOrders(list);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat pesanan.');
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  // Pull-to-refresh
  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);
  const retry = () => { setLoading(true); setError(''); load(); };

  // useEffect + cleanup: tunggu 300 ms setelah user berhenti mengetik, baru perbarui `debounced`.
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim().toLowerCase()), 300);
    return () => clearTimeout(t);
  }, [query]);

  // useMemo: daftar hasil saring hanya dihitung ulang saat orders / status / kata kunci berubah.
  const shown = useMemo(
    () => orders.filter((o) =>
      (!activeStatus || o.status === activeStatus) &&
      (!debounced || [o.id, o.customerName, o.shirtModel].some((v) => v.toLowerCase().includes(debounced)))),
    [orders, activeStatus, debounced],
  );

  const clearSearch = () => { setQuery(''); setDebounced(''); searchRef.current?.focus(); };
  // setParams: ubah parameter route yang sedang aktif tanpa pindah halaman (undefined = hapus filter).
  const filterBy = (st: OrderStatus | null) => router.setParams({ status: st ?? undefined });

  return (
    <Screen
      tabBar
      keyboardShouldPersistTaps="handled"
      refreshing={refreshing}
      onRefresh={refresh}
      header={<ScreenHeader eyebrow="(ORDERS)" title="Pesanan" />}
    >
      <View style={st.searchWrap}>
        <Feather name="search" size={16} color={C.muted} />
        <TextInput
          ref={searchRef}
          style={st.search}
          placeholder="Cari ID, nama, atau model kaos"
          placeholderTextColor={C.muted}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
        />
      </View>

      <View style={st.tabsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.tabs}>
          <Pressable
            onPress={() => filterBy(null)}
            style={[st.tab, !activeStatus && st.tabActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: !activeStatus }}
          >
            <Text style={[st.tabTxt, !activeStatus && st.tabTxtActive]}>SEMUA</Text>
          </Pressable>
          {STATUS_FLOW.map((stItem) => {
            const active = activeStatus === stItem;
            return (
              <Pressable
                key={stItem}
                onPress={() => filterBy(stItem)}
                style={[st.tab, active && st.tabActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[st.tabTxt, active && st.tabTxtActive]}>{STATUS_LABEL[stItem].toUpperCase()}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <Text style={[s.label, st.count]}>Menampilkan {shown.length} dari {orders.length} pesanan</Text>

      {loading && orders.length === 0 && <Loading label="Memuat pesanan..." />}
      {!loading && !!error && orders.length === 0 && <ErrorMessage message={error} onRetry={retry} />}
      {!!error && orders.length > 0 && <Text style={[s.err, st.errInline]}>{error}</Text>}

      {!loading && !error && orders.length === 0 && (
        <View style={st.empty}>
          <DisplayTitle size="m">Belum ada pesanan.</DisplayTitle>
          <Text style={[s.sub, st.emptyTxt]}>Pesanan yang kamu buat akan muncul di sini.</Text>
        </View>
      )}

      {orders.length > 0 && shown.length === 0 && (
        <View style={st.empty}>
          <DisplayTitle size="m">Tidak ada yang cocok.</DisplayTitle>
          <Text style={[s.sub, st.emptyTxt]}>Coba kata kunci atau filter lain.</Text>
          <Btn title="Hapus Pencarian" ghost small onPress={clearSearch} style={{ marginTop: 16 }} />
        </View>
      )}

      {shown.map((o) => (
        <OrderCard key={o.id} order={o} onPress={() => router.push({ pathname: '/orders/[id]', params: { id: o.id } })} />
      ))}
    </Screen>
  );
}

const st = StyleSheet.create({
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.lineLight,
    marginBottom: S.md,
  },
  search: {
    flex: 1,
    color: C.ink,
    fontSize: 15,
    fontFamily: F.body,
    paddingVertical: 12,
  },
  tabsWrap: {
    borderBottomWidth: 1,
    borderBottomColor: C.lineLight,
    marginHorizontal: -S.gutter,
  },
  tabs: {
    paddingHorizontal: S.gutter,
    gap: 24,
  },
  tab: {
    minHeight: 44,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },
  tabActive: { borderBottomColor: C.ink },
  tabTxt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.2,
    color: C.muted,
  },
  tabTxtActive: { color: C.ink },
  count: {
    marginTop: S.md,
    marginBottom: S.sm,
  },
  empty: {
    paddingVertical: 36,
    borderTopWidth: 1,
    borderTopColor: C.lineLight,
    marginTop: S.sm,
  },
  emptyTxt: { marginTop: S.sm },
  errInline: { marginTop: S.sm },
});
