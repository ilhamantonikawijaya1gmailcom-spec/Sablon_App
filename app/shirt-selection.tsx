import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Btn from '@/components/Btn';
import Chip from '@/components/Chip';
import KaosCard from '@/components/KaosCard';
import { useDraft } from '@/context/DraftContext';
import { KAOS_COLORS } from '@/data/kaos';
import { SHIRT_TYPE_LABEL, ShirtColor, ShirtType, SIZES_BY_TYPE, Size } from '@/types/shirt';
import { C, s } from '@/utils/theme';

const GAP = 12;
const PAD = 20;
const DEFAULT_SIZE: Size = 'L';
const TYPES: ShirtType[] = ['regular', 'oversize'];

// Katalog 8 warna kaos polos (port dari katalog-kaos) lalu pilih potongan & ukuran.
export default function ShirtSelectionScreen() {
  const router = useRouter();
  const { draft, update } = useDraft();
  const { width: winW } = useWindowDimensions();
  const [gridWidth, setGridWidth] = useState(0);
  const [pinned, setPinned] = useState<ShirtColor | null>(draft.color);
  const [hovered, setHovered] = useState<ShirtColor | null>(null);

  // Hanya satu video 360° aktif: kartu yang sedang disorot, atau yang terakhir diketuk.
  const active = hovered ?? pinned;

  const fallbackWidth = Math.max(0, Math.floor((winW - PAD * 2 - GAP) / 2));
  const cardWidth = gridWidth > 0 ? Math.floor((gridWidth - GAP) / 2) : fallbackWidth;

  const selectColor = (slug: ShirtColor) => {
    if (draft.color === slug) return;
    update({ color: slug, design: null, previewUri: null });
  };

  const pasteDesign = (slug: ShirtColor) => {
    const type = draft.type ?? 'regular';
    const sizes = SIZES_BY_TYPE[type];
    const size = draft.size && sizes.includes(draft.size) ? draft.size : DEFAULT_SIZE;
    update({
      ...(draft.color !== slug ? { color: slug, design: null, previewUri: null } : {}),
      type,
      size,
    });
    router.push('/mockup-editor');
  };

  const setType = (type: ShirtType) => {
    const sizes = SIZES_BY_TYPE[type];
    update({ type, size: draft.size && sizes.includes(draft.size) ? draft.size : null });
  };

  const sizes = useMemo(() => (draft.type ? SIZES_BY_TYPE[draft.type] : []), [draft.type]);
  const ready = !!(draft.color && draft.type && draft.size);

  const goStudio = () => {
    if (!draft.color || !draft.type || !draft.size) return;
    router.push('/mockup-editor');
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>KAOS POLOS LENGAN PENDEK · STUDIO SABLON</Text>
      <Text style={styles.title}>
        Warna berganti.{'\n'}Potongan tetap.
      </Text>
      <Text style={styles.lede}>
        Delapan pilihan warna untuk satu potongan kaos polos. Sorot atau ketuk kaos untuk memutar tampak 360°, lalu
        tempelkan logo dan gambar di Studio Sablon.
      </Text>

      <View style={styles.catalogHead}>
        <Text style={styles.catalogTitle}>Katalog warna</Text>
        <Text style={styles.catalogTip}>
          {Platform.OS === 'web' ? 'Sorot atau ketuk kartu untuk memutar 360°' : 'Ketuk kaos untuk memutar 360°'}
        </Text>
      </View>

      <View style={styles.grid} onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
        {KAOS_COLORS.map((c) => (
          <KaosCard
            key={c.slug}
            color={c}
            width={cardWidth}
            selected={draft.color === c.slug}
            spinning={active === c.slug}
            onSelect={() => selectColor(c.slug)}
            onToggleSpin={() => setPinned((p) => (p === c.slug ? null : c.slug))}
            onHoverIn={() => setHovered(c.slug)}
            onHoverOut={() => setHovered((h) => (h === c.slug ? null : h))}
            onPasteDesign={() => pasteDesign(c.slug)}
          />
        ))}
      </View>

      <View style={styles.options}>
        <Text style={s.h2}>Potongan</Text>
        <View style={s.row}>
          {TYPES.map((t) => (
            <Chip key={t} label={SHIRT_TYPE_LABEL[t]} active={draft.type === t} onPress={() => setType(t)} />
          ))}
        </View>

        <Text style={s.h2}>Ukuran</Text>
        {draft.type ? (
          <View style={s.row}>
            {sizes.map((z) => (
              <Chip key={z} label={z} active={draft.size === z} onPress={() => update({ size: z })} />
            ))}
          </View>
        ) : (
          <Text style={s.sub}>Pilih potongan dulu untuk melihat ukuran yang tersedia.</Text>
        )}
      </View>

      <Btn title="Lanjut ke Studio Sablon" disabled={!ready} onPress={goStudio} />
      {!ready && (
        <Text style={styles.hint}>
          Pilih warna, potongan, dan ukuran terlebih dahulu. Atau tekan “Tempel desain” pada salah satu kartu — potongan
          Regular dan ukuran L dipilih otomatis.
        </Text>
      )}

      <View style={styles.note}>
        <Text style={styles.noteTitle}>Tentang pratinjau ini</Text>
        <Text style={styles.noteText}>
          Semua gambar adalah render 3D dari satu model kaos. Warna di layar bisa berbeda sedikit dari kain asli,
          tergantung pencahayaan dan kalibrasi layar.
        </Text>
        <Text style={styles.noteText}>
          Saat diam, kartu menampilkan gambar tetap. Video 360° baru dimuat dan diputar ketika kartu disorot atau
          diketuk, lalu berhenti saat kursor pergi atau kartu diketuk lagi.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: PAD, paddingBottom: 48 },
  kicker: {
    color: C.accent,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  title: {
    color: C.text,
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 36,
    letterSpacing: -1.2,
  },
  lede: {
    color: C.sub,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
    marginBottom: 24,
  },
  catalogHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  catalogTitle: { color: C.text, fontSize: 19, fontWeight: '800', letterSpacing: -0.4 },
  catalogTip: { color: C.sub, fontSize: 12, textAlign: 'right', flexShrink: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  options: { marginTop: 26, paddingTop: 18, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  hint: { color: C.sub, fontSize: 12.5, lineHeight: 18, marginTop: 10 },
  note: {
    marginTop: 30,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.line,
  },
  noteTitle: { color: C.text, fontSize: 14, fontWeight: '700', marginBottom: 6 },
  noteText: { color: C.sub, fontSize: 12.5, lineHeight: 19, marginBottom: 6 },
});
