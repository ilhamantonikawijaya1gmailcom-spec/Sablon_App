import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { C, F, R } from '../utils/theme';

export default function Chip({ label, active, disabled, onPress }: {
  label: string; active?: boolean; disabled?: boolean; onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active, disabled: !!disabled }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        st.chip,
        {
          borderColor: active ? C.ink : C.lineLight,
          backgroundColor: active ? C.ink : 'transparent',
          opacity: disabled ? 0.3 : pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text style={[st.txt, { color: active ? C.paper : C.ink }]}>{label.toUpperCase()}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: R.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.2,
  },
});
