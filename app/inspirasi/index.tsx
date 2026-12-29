import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import DisplayTitle from '@/components/DisplayTitle';
import ErrorMessage from '@/components/ErrorMessage';
import ProductCard from '@/components/ProductCard';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { getFavoriteIds, toggleFavorite } from '@/services/favoriteService';
import { getShirts } from '@/services/productService';
import { ShirtProduct } from '@/types/product';
import { C, F, R, S, s } from '@/utils/theme';

export default function InspirasiScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const cardW = (width - S.gutter * 2 - 12) / 2;
  const [shirts, setShirts] = useState<ShirtProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [favorites, setFavorites] = useState<number[]>([]);
  const [query, setQuery] = useState('');
  const [onlyFavorite, setOnlyFavorite] = useState(false);

  const [reloadKey, setReloadKey] = useState(0); // dinaikkan saat "Coba Lagi" agar effect memuat ulang

  // Memuat daftar kaos dari API. setState hanya dipanggil dari callback async (bukan sinkron di dalam effect).
  useEffect(() => {
    let active = true;
    getShirts()
      .then((res) => {
        if (!active) return;
        if (res.success) setShirts(res.data);
        else setError(res.message);
      })
      .catch(() => { if (active) setError('Gagal memuat data. Periksa koneksi internet.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reloadKey]);

  // Dipanggil dari tombol "Coba Lagi" (bukan dari effect) sehingga aman memanggil setState sinkron.
  const retry = useCallback(() => {
    setLoading(true);
    setError('');
    setReloadKey((k) => k + 1);
  }, []);

  // Favorit dibaca ulang setiap layar kembali fokus (mis. setelah mengubah favorit di halaman detail).
  useFocusEffect(useCallback(() => { getFavoriteIds().then(setFavorites); }, []));

  // useMemo: saring daftar hanya saat data, kata kunci, atau filter favorit berubah.
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shirts.filter((p) =>
      (!onlyFavorite || favorites.includes(p.id)) &&
      (!q ||
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))));
  }, [shirts, favorites, query, onlyFavorite]);

  const onToggle = (id: number) => { toggleFavorite(id).then(setFavorites); };

  return (
    <Screen
      tabBar
      keyboardShouldPersistTaps="handled"
      header={<ScreenHeader eyebrow="(LIBRARY)" title="Referensi Desain" />}
    >
      <Text style={[s.sub, st.lead]}>
        Referensi desain kaos sablon dari Flickr. Pilih yang menginspirasi, lalu buat versimu sendiri.
      </Text>

      {loading && (
        <View style={st.grid}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={{ width: cardW }}>
              <View style={st.skelImg} />
              <View style={[st.skelBar, { width: '45%' }]} />
              <View style={[st.skelBar, { width: '85%' }]} />
            </View>
          ))}
        </View>
      )}
      {!loading && !!error && <ErrorMessage message={error} onRetry={retry} />}

      {!loading && !error && (
        <View>
          <View style={st.searchWrap}>
            <Feather name="search" size={16} color={C.muted} />
            <TextInput
              style={st.search}
              placeholder="Cari desain, kreator, atau tag"
              placeholderTextColor={C.muted}
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
            />
          </View>

          <View style={st.tabsWrap}>
            <Pressable
              onPress={() => setOnlyFavorite(false)}
              style={[st.tab, !onlyFavorite && st.tabActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: !onlyFavorite }}
            >
              <Text style={[st.tabTxt, !onlyFavorite && st.tabTxtActive]}>SEMUA</Text>
            </Pressable>
            <Pressable
              onPress={() => setOnlyFavorite(true)}
              style={[st.tab, onlyFavorite && st.tabActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: onlyFavorite }}
            >
              <Text style={[st.tabTxt, onlyFavorite && st.tabTxtActive]}>FAVORIT ({favorites.length})</Text>
            </Pressable>
          </View>

          <Text style={[s.label, st.count]}>Menampilkan {shown.length} dari {shirts.length} referensi</Text>

          {shown.length === 0 && (
            <View style={st.empty}>
              <DisplayTitle size="m">
                {onlyFavorite && !query ? 'Belum ada favorit.' : 'Tidak ada referensi yang cocok.'}
              </DisplayTitle>
              <Text style={[s.sub, { marginTop: S.sm }]}>
                {onlyFavorite && !query
                  ? 'Tap ikon hati pada referensi untuk menyimpannya.'
                  : 'Coba kata kunci lain.'}
              </Text>
            </View>
          )}

          <View style={st.grid}>
            {shown.map((p) => (
              <View key={p.id} style={{ width: cardW }}>
                <ProductCard
                  item={p}
                  favorite={favorites.includes(p.id)}
                  onPress={() => router.push({ pathname: '/inspirasi/[id]', params: { id: String(p.id) } })}
                  onToggleFavorite={() => onToggle(p.id)}
                />
              </View>
            ))}
          </View>
        </View>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  lead: { marginBottom: S.lg },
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
    flexDirection: 'row',
    gap: 24,
    borderBottomWidth: 1,
    borderBottomColor: C.lineLight,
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
  count: { marginTop: S.md, marginBottom: S.lg },
  empty: {
    paddingVertical: 28,
    borderTopWidth: 1,
    borderTopColor: C.lineLight,
    marginBottom: S.lg,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 12,
    rowGap: 28,
  },
  skelImg: {
    width: '100%',
    aspectRatio: 4 / 5,
    backgroundColor: C.paperAlt,
    borderRadius: R.media,
    marginBottom: 12,
  },
  skelBar: {
    height: 10,
    backgroundColor: C.paperAlt,
    marginBottom: 8,
  },
});
