import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ShirtProduct } from '../types/product';
import { C, F, R } from '../utils/theme';

type Props = { item: ShirtProduct; favorite: boolean; onPress: () => void; onToggleFavorite: () => void };

export default function ProductCard({ item, favorite, onPress, onToggleFavorite }: Props) {
  const tag = item.tags[0];
  // onLayout: ukur lebar kartu agar gambar diberi ukuran angka eksplisit (menghindari gambar ter-zoom di Fabric).
  const [w, setW] = useState(0);
  return (
    <View style={st.card}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={item.title}>
        <View style={st.imageWrap} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
          {w > 0 && (
            <Image
              source={{ uri: item.thumbnail }}
              style={{ width: w, height: (w * 5) / 4 }}
              resizeMode="contain"
            />
          )}
        </View>
        <View style={st.info}>
          <Text style={st.brand} numberOfLines={1}>{item.brand}</Text>
          <Text style={st.title} numberOfLines={2}>{item.title}</Text>
          <View style={st.metaRow}>
            <Text style={st.source}>FLICKR</Text>
            {!!tag && <Text style={st.tag} numberOfLines={1}>#{tag}</Text>}
          </View>
        </View>
      </Pressable>
      {/* Tombol favorit jadi sibling (bukan di dalam Pressable kartu) agar HTML web tidak punya <button> bersarang. */}
      <Pressable
        onPress={onToggleFavorite}
        hitSlop={8}
        style={st.heart}
        accessibilityRole="button"
        accessibilityLabel={favorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}
      >
        <Ionicons name={favorite ? 'heart' : 'heart-outline'} size={20} color={favorite ? C.accent : C.ink} />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  card: { width: '100%' },
  imageWrap: {
    width: '100%',
    aspectRatio: 4 / 5,
    backgroundColor: C.paperAlt,
    borderRadius: R.media,
    overflow: 'hidden',
  },
  heart: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { paddingTop: 10 },
  brand: {
    fontFamily: F.mono,
    fontSize: 9.5,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: C.muted,
    marginBottom: 4,
  },
  title: {
    fontFamily: F.medium,
    fontSize: 13,
    lineHeight: 18,
    color: C.ink,
    marginBottom: 6,
  },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  source: { fontFamily: F.mono, fontSize: 10, letterSpacing: 1.1, color: C.ink },
  tag: { fontFamily: F.mono, fontSize: 10, color: C.muted, flexShrink: 1 },
});
