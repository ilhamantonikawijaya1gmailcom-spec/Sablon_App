import React from 'react';
import { StyleSheet, View } from 'react-native';
import { type LatLng } from '../utils/maps';
import { C } from '../utils/theme';

// Web: react-native-maps tidak didukung -> tampilkan embed Google Maps (tanpa API key).
export default function LocationPreview({ value }: { value: LatLng }) {
  const src = `https://maps.google.com/maps?q=${value.latitude},${value.longitude}&z=15&output=embed`;
  return (
    <View style={st.wrap}>
      {React.createElement('iframe', {
        src,
        title: 'Lokasi Pengiriman',
        style: { border: 0, width: '100%', height: '100%' },
      })}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: {
    height: 180,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.lineLight,
    backgroundColor: C.paperAlt,
  },
});
