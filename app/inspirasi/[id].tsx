import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import DisplayTitle from '@/components/DisplayTitle';
import ErrorMessage from '@/components/ErrorMessage';
import Loading from '@/components/Loading';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import SpecList, { SpecRow } from '@/components/SpecList';
import { useDraft } from '@/context/DraftContext';
import { getFavoriteIds, toggleFavorite } from '@/services/favoriteService';
import { getShirtById } from '@/services/productService';
import { ShirtProduct } from '@/types/product';
import { C, F, R, S, s } from '@/utils/theme';

function DetailImage({ item }: { item: ShirtProduct }) {
  const [failed, setFailed] = useState(false);
  // onLayout: beri ukuran angka eksplisit pada Image (menghindari gambar ter-zoom di Fabric RN 0.88).
  const [w, setW] = useState(0);
  return (
    <View style={st.imageWrap} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <Image
          source={{ uri: failed ? item.thumbnail : item.image }}
          onError={() => setFailed(true)}
          style={{ width: w, height: (w * 5) / 4 }}
          resizeMode="contain"
        />
      )}
    </View>
  );
}

export default function InspirasiDetailScreen() {
  const router = useRouter();
  const { reset } = useDraft();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [product, setProduct] = useState<ShirtProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [favorites, setFavorites] = useState<number[]>([]);
  const [reloadKey, setReloadKey] = useState(0); // dinaikkan saat "Coba Lagi" agar effect berjalan ulang

  // Versi .then() / .catch() / .finally(): getShirtById() mengembalikan Promise.
  // `active` mencegah update state jika user sudah meninggalkan halaman.
  useEffect(() => {
    let active = true;
    getShirtById(Number(id))
      .then((res) => { if (active) setProduct(res.data); })
      .catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : 'Gagal memuat detail referensi.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, reloadKey]);

  // Dipanggil dari tombol "Coba Lagi" (bukan dari effect), jadi aman memanggil setState sinkron.
  const retry = () => {
    setLoading(true);
    setError('');
    setReloadKey((k) => k + 1);
  };

  useEffect(() => { getFavoriteIds().then(setFavorites); }, []);

  // canGoBack: aman jika halaman dibuka langsung lewat deep link tanpa riwayat.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/inspirasi'));
  const startDesign = () => { reset(); router.push('/shirt-selection'); };

  const header = <ScreenHeader eyebrow="REFERENSI" back onBack={goBack} fallback="/inspirasi" />;

  if (loading) {
    return (
      <Screen header={header}>
        <Loading label="Memuat detail referensi..." />
      </Screen>
    );
  }
  if (error || !product) {
    return (
      <Screen header={header}>
        <ErrorMessage message={error || 'Referensi desain tidak ditemukan.'} onRetry={retry} />
        <Btn title="← Kembali" ghost onPress={goBack} style={{ marginTop: S.lg }} />
      </Screen>
    );
  }

  const isFavorite = favorites.includes(product.id);
  return (
    <Screen header={header}>
      <DetailImage key={product.id} item={product} />

      <Text style={[s.label, st.brand]}>{product.brand} — FLICKR</Text>
      <DisplayTitle size="l" style={st.title}>{product.title}</DisplayTitle>

      <SpecList style={st.specs}>
        <SpecRow label="Kreator" value={product.brand} />
        <SpecRow label="Sumber" value="Flickr public feed" />
        <SpecRow
          label="Tag"
          value={product.tags.length ? product.tags.map((t) => `#${t}`).join(' ') : '-'}
          last
        />
      </SpecList>

      <Text style={[s.body, st.desc]}>{product.description}</Text>

      <Pressable
        onPress={() => { toggleFavorite(product.id).then(setFavorites); }}
        style={st.favRow}
        accessibilityRole="button"
        accessibilityLabel={isFavorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}
      >
        <Ionicons name={isFavorite ? 'heart' : 'heart-outline'} size={20} color={isFavorite ? C.accent : C.ink} />
        <Text style={st.favTxt}>{isFavorite ? 'HAPUS DARI FAVORIT' : 'TAMBAH KE FAVORIT'}</Text>
      </Pressable>

      <Btn title="Mulai Design Kaosmu →" onPress={startDesign} style={{ marginTop: S.xl }} />
      <Btn
        title="Buka Sumber di Flickr ↗"
        ghost
        onPress={() => { Linking.openURL(product.sourceUrl).catch(() => {}); }}
        style={{ marginTop: S.sm }}
      />

      <Text style={[s.sub, st.note]}>
        Ini hanya referensi desain. Model, warna, dan ukuran dipilih di langkah berikutnya.
      </Text>

      <Pressable onPress={goBack} hitSlop={8} style={st.back} accessibilityRole="button">
        <Text style={st.backTxt}>← Kembali</Text>
      </Pressable>
    </Screen>
  );
}

const st = StyleSheet.create({
  imageWrap: {
    width: '100%',
    aspectRatio: 4 / 5,
    backgroundColor: C.paperAlt,
    borderRadius: R.media,
    overflow: 'hidden',
    marginBottom: S.xl,
  },
  brand: { marginBottom: S.sm },
  title: { marginBottom: S.lg },
  specs: { marginBottom: S.xl },
  desc: { color: C.muted },
  favRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.lineLight,
    marginTop: S.xl,
  },
  favTxt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: C.ink,
  },
  note: { marginTop: S.md },
  back: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginTop: S.xl },
  backTxt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: C.ink,
  },
});
