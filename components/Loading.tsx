import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { C, s } from '../utils/theme';

export default function Loading({ label = 'Memuat data...' }: { label?: string }) {
  return (
    <View style={st.wrap} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator size="small" color={C.ink} />
      <Text style={[s.label, st.label]}>{label.toUpperCase()}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 48, gap: 12 },
  label: { letterSpacing: 1.4 },
});
