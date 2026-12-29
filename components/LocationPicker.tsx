import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatCoords, gmapsUrl, type LatLng } from '../utils/maps';
import { C, F, S } from '../utils/theme';

type Props = {
  value: LatLng | null;
  onChange: (v: LatLng | null) => void;
};

// react-native-maps tidak mendukung web: di web peta pemilih diganti info + link Google Maps.
export default function LocationPicker({ value, onChange }: Props) {
  if (!value) {
    return (
      <View style={st.box}>
        <Text style={st.hint}>
          Memilih titik lokasi lewat peta tersedia di aplikasi Android/iOS. Di web, isi alamat secara manual.
        </Text>
      </View>
    );
  }
  return (
    <View style={st.box}>
      <Text style={st.coords}>Lokasi dipilih: {formatCoords(value)}</Text>
      <View style={st.row}>
        <Pressable
          onPress={() => {
            // Buka Google Maps di tab baru (web)
            if (typeof window !== 'undefined') window.open(gmapsUrl(value.latitude, value.longitude), '_blank');
          }}
          accessibilityRole="button"
        >
          <Text style={st.link}>BUKA DI GOOGLE MAPS</Text>
        </Pressable>
        <Pressable onPress={() => onChange(null)} accessibilityRole="button">
          <Text style={st.clear}>HAPUS TITIK</Text>
        </Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderColor: C.lineLight,
    borderRadius: 6,
    backgroundColor: C.paperAlt,
    padding: S.md,
    marginTop: S.xs,
    marginBottom: S.md,
  },
  hint: { fontFamily: F.body, fontSize: 12, lineHeight: 18, color: C.muted },
  coords: { fontFamily: F.mono, fontSize: 11, color: C.muted, marginBottom: S.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { fontFamily: F.mono, fontSize: 10, letterSpacing: 1.2, color: C.ink },
  clear: { fontFamily: F.mono, fontSize: 10, letterSpacing: 1.2, color: C.accent },
});
