import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { KaosColor } from '@/data/kaos';
import { C } from '@/utils/theme';
import KaosSpinMedia from './KaosSpinMedia';

type Props = {
  color: KaosColor;
  width: number;
  selected: boolean;
  spinning: boolean;
  onSelect: () => void;
  onToggleSpin: () => void;
  onHoverIn: () => void;
  onHoverOut: () => void;
  onPasteDesign: () => void;
};

// Kartu katalog kaos polos: gambar diam, video 360° saat disorot/diketuk,
// dan tombol "Tempel desain" untuk langsung membuka Studio Sablon.
export default function KaosCard({
  color,
  width,
  selected,
  spinning,
  onSelect,
  onToggleSpin,
  onHoverIn,
  onHoverOut,
  onPasteDesign,
}: Props) {
  return (
    <View style={[styles.card, { width }]}>
      <Pressable
        onPress={() => {
          onSelect();
          onToggleSpin();
        }}
        onHoverIn={onHoverIn}
        onHoverOut={onHoverOut}
        accessibilityRole="button"
        accessibilityLabel={
          spinning
            ? `Kaos ${color.name} sedang berputar 360 derajat`
            : `Pilih dan putar kaos ${color.name} 360 derajat`
        }
        accessibilityState={{ selected, busy: spinning }}
        style={[styles.stageWrap, selected && styles.stageWrapSelected]}
      >
        <View style={styles.stage}>
          <KaosSpinMedia color={color} active={spinning} />
          {selected && (
            <View style={styles.selectedBadge}>
              <Text style={styles.selectedBadgeText}>DIPILIH</Text>
            </View>
          )}
          <View style={styles.cue}>
            <Text style={styles.cueIcon}>↻</Text>
            <Text style={styles.cueText}>{spinning ? 'Memutar' : '360°'}</Text>
          </View>
        </View>
      </Pressable>

      <View style={styles.meta}>
        <View style={styles.nameRow}>
          <View style={[styles.swatch, { backgroundColor: color.swatch }]} />
          <Text style={styles.name} numberOfLines={1}>
            {color.name}
          </Text>
          <Text style={styles.en} numberOfLines={1}>
            {color.nameEn}
          </Text>
        </View>
        <Text style={styles.hex}>{color.hex}</Text>
      </View>

      <Pressable
        onPress={onPasteDesign}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Tempel desain di kaos ${color.name}`}
        style={({ pressed }) => [styles.paste, pressed && { opacity: 0.6 }]}
      >
        <Text style={[styles.plus, selected && { color: C.accent }]}>+</Text>
        <Text style={[styles.pasteText, selected && { color: C.accent }]}>Tempel desain</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { minWidth: 0 },
  stageWrap: {
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: 16,
    padding: 2,
  },
  stageWrapSelected: { borderColor: C.accent },
  stage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#bdb7ac',
  },
  selectedBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: C.accent,
  },
  selectedBadgeText: {
    color: '#fff',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  cue: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(246,243,237,0.92)',
  },
  cueIcon: { color: '#1a1815', fontSize: 12, fontWeight: '700' },
  cueText: { color: '#1a1815', fontSize: 11, fontWeight: '700' },
  meta: {
    marginTop: 10,
    paddingHorizontal: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  nameRow: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  name: { color: C.text, fontSize: 14, fontWeight: '700', flexShrink: 0 },
  en: { color: C.sub, fontSize: 11.5, flexShrink: 1 },
  hex: { color: C.sub, fontSize: 10.5, letterSpacing: 0.4, flexShrink: 0 },
  paste: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: 6,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  plus: { color: C.sub, fontSize: 15, fontWeight: '700', lineHeight: 17 },
  pasteText: { color: C.sub, fontSize: 12, fontWeight: '600' },
});
