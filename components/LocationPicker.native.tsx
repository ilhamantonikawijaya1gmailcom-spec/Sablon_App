import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, type MapPressEvent, type MarkerDragStartEndEvent } from 'react-native-maps';
import { DEFAULT_REGION, formatCoords, type LatLng } from '../utils/maps';
import { C, F, S } from '../utils/theme';

type Props = {
  value: LatLng | null;
  onChange: (v: LatLng | null) => void;
};

// Peta pemilih lokasi (Android/iOS, Google Maps / Apple Maps).
// Tap peta untuk menaruh pin; marker juga bisa digeser. scrollEnabled=false agar tidak bentrok ScrollView form.
export default function LocationPicker({ value, onChange }: Props) {
  return (
    <View>
      <View style={st.mapWrap}>
        <MapView
          style={st.map}
          initialRegion={value ? { ...value, latitudeDelta: 0.01, longitudeDelta: 0.01 } : DEFAULT_REGION}
          onPress={(e: MapPressEvent) => onChange(e.nativeEvent.coordinate)}
          scrollEnabled={false}
          toolbarEnabled={false}
          pitchEnabled={false}
          rotateEnabled={false}
          loadingEnabled
        >
          {value && (
            <Marker
              coordinate={value}
              draggable
              pinColor={C.accent}
              onDragEnd={(e: MarkerDragStartEndEvent) => onChange(e.nativeEvent.coordinate)}
            />
          )}
        </MapView>
      </View>

      {value ? (
        <View style={st.row}>
          <Text style={st.coords}>{formatCoords(value)}</Text>
          <Pressable
            onPress={() => onChange(null)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Hapus titik lokasi"
          >
            <Text style={st.clear}>HAPUS TITIK</Text>
          </Pressable>
        </View>
      ) : (
        <Text style={st.hint}>Ketuk peta untuk menandai titik pengiriman (opsional).</Text>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  mapWrap: {
    height: 200,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.lineLight,
    marginTop: S.xs,
    marginBottom: S.sm,
    backgroundColor: C.paperAlt,
  },
  map: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: S.md,
  },
  coords: { fontFamily: F.mono, fontSize: 11, color: C.muted },
  clear: { fontFamily: F.mono, fontSize: 10, letterSpacing: 1.2, color: C.accent },
  hint: { fontFamily: F.body, fontSize: 12, lineHeight: 18, color: C.muted, marginBottom: S.md },
});
