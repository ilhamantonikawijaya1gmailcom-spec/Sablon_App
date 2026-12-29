import React from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { type LatLng } from '../utils/maps';
import { C } from '../utils/theme';

// Peta baca-saja untuk Detail Pesanan (Android/iOS): marker lokasi pengiriman, tidak bisa digeser.
export default function LocationPreview({ value }: { value: LatLng }) {
  return (
    <View style={st.wrap} pointerEvents="none">
      <MapView
        style={st.map}
        initialRegion={{ ...value, latitudeDelta: 0.012, longitudeDelta: 0.012 }}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        loadingEnabled
      >
        <Marker coordinate={value} pinColor={C.accent} />
      </MapView>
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
  map: { flex: 1 },
});
