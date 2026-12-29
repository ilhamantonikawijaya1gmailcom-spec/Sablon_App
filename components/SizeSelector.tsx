import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Size } from '../types/shirt';
import { s } from '../utils/theme';
import Chip from './Chip';

const ALL: Size[] = ['S', 'M', 'L', 'XL', 'OVERSIZE'];
export default function SizeSelector({ value, available, onChange }: {
  value: Size | null; available?: Size[]; onChange: (s: Size) => void;
}) {
  return (
    <View>
      <Text style={[s.label, st.label]}>Ukuran</Text>
      <View style={[s.row, st.row]}>
        {ALL.map((z) => (
          <Chip key={z} label={z} active={value === z} disabled={!!available && !available.includes(z)} onPress={() => onChange(z)} />
        ))}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  label: { marginBottom: 12 },
  row: { gap: 8 },
});
