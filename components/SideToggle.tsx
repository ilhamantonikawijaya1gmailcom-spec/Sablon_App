import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DesignSide } from '../types/shirt';
import { C, F, R } from '../utils/theme';

const OPTIONS: { value: DesignSide; label: string }[] = [
  { value: 'front', label: 'DEPAN' },
  { value: 'back', label: 'BELAKANG' },
];

// marks: penanda sisi yang sudah punya desain (titik kecil di sebelah label).
export default function SideToggle({ value, onChange, dark, marks }: {
  value: DesignSide; onChange: (side: DesignSide) => void; dark?: boolean;
  marks?: Partial<Record<DesignSide, boolean>>;
}) {
  return (
    <View style={[st.wrap, dark && st.wrapDark]} accessibilityRole="tablist">
      {OPTIONS.map((o) => {
        const active = value === o.value;
        const marked = !!marks?.[o.value];
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[st.btn, active && (dark ? st.btnActiveDark : st.btnActive)]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`Sisi ${o.label.toLowerCase()}${marked ? ' (sudah ada desain)' : ''}`}
          >
            <View style={st.row}>
              <Text style={[st.txt, dark && st.txtDark, active && (dark ? st.txtActiveDark : st.txtActive)]}>
                {o.label}
              </Text>
              {marked && (
                <View
                  style={[
                    st.dot,
                    dark && st.dotDark,
                    active && (dark ? st.dotActiveDark : st.dotActive),
                  ]}
                />
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: C.lineLight,
    borderRadius: R.control,
    overflow: 'hidden',
    backgroundColor: C.paper,
  },
  wrapDark: { borderColor: C.lineDark, backgroundColor: C.ink },
  btn: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  btnActive: { backgroundColor: C.ink },
  btnActiveDark: { backgroundColor: C.paper },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  txt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.3,
    color: C.muted,
  },
  txtDark: { color: C.mutedDark },
  txtActive: { color: C.paper },
  txtActiveDark: { color: C.ink },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.muted },
  dotDark: { backgroundColor: C.mutedDark },
  dotActive: { backgroundColor: C.paper },
  dotActiveDark: { backgroundColor: C.ink },
});
