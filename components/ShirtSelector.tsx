import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SHIRT_COLORS } from '../data/shirtColors';
import { ShirtColor, ShirtType } from '../types/shirt';
import { C, F, R, s } from '../utils/theme';

const MODELS: { value: ShirtType; label: string; caption: string }[] = [
  { value: 'regular', label: 'Regular', caption: 'Potongan standar' },
  { value: 'oversize', label: 'Oversize', caption: 'Potongan longgar' },
];

export default function ShirtSelector({ type, color, onType, onColor }: {
  type: ShirtType | null; color: ShirtColor | null;
  onType: (t: ShirtType) => void; onColor: (c: ShirtColor) => void;
}) {
  return (
    <View>
      <Text style={[s.label, st.label]}>Model</Text>
      <View style={st.modelRow}>
        {MODELS.map((m) => {
          const active = type === m.value;
          return (
            <Pressable
              key={m.value}
              onPress={() => onType(m.value)}
              style={[st.modelCard, active && st.modelActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={m.label}
            >
              <Text style={st.modelTitle}>{m.label}</Text>
              <Text style={st.modelCaption}>{m.caption}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[s.label, st.label]}>Warna</Text>
      <View style={st.colorGrid}>
        {SHIRT_COLORS.map((c) => {
          const active = color === c.value;
          return (
            <Pressable
              key={c.value}
              onPress={() => onColor(c.value)}
              style={[st.colorChip, active && st.colorActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Warna ${c.label}`}
            >
              <View style={[st.swatch, { backgroundColor: c.hex }]} />
              <Text style={st.colorLabel} numberOfLines={1}>{c.label.toUpperCase()}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  label: { marginBottom: 12 },
  modelRow: { flexDirection: 'row', gap: 12, marginBottom: 28 },
  modelCard: {
    flex: 1,
    minHeight: 76,
    borderWidth: 1,
    borderColor: C.lineLight,
    borderRadius: R.control,
    padding: 14,
    justifyContent: 'center',
  },
  modelActive: { borderColor: C.ink, backgroundColor: C.paperAlt },
  modelTitle: { fontFamily: F.semibold, fontSize: 15, color: C.ink, marginBottom: 4 },
  modelCaption: { fontFamily: F.body, fontSize: 12, color: C.muted },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  colorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    width: '48%',
    flexGrow: 1,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: C.lineLight,
    borderRadius: R.control,
    backgroundColor: C.paper,
  },
  colorActive: { borderColor: C.ink, backgroundColor: C.paperAlt },
  swatch: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: 'rgba(0,0,0,0.14)' },
  colorLabel: { fontFamily: F.mono, fontSize: 10, letterSpacing: 0.9, color: C.ink, flexShrink: 1 },
});
