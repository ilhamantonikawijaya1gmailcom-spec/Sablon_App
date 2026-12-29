import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { buildMapHtml, type LatLng } from './petaOsmHtml';

export type { LatLng };
export type PetaOsmRef = {
  pindahPin: (pos: LatLng, zoom?: number) => void;
  hapusPin: () => void;
};

type Props = {
  initial: LatLng;
  initialPin?: LatLng | null;
  onPick?: (pos: LatLng) => void;
  style?: StyleProp<ViewStyle>;
};

// Versi web: react-native-webview tidak berjalan di browser, jadi peta dirender lewat <iframe>.
// Pesan pin dari dalam iframe masuk sebagai window message biasa.
const PetaOsmWeb = forwardRef<PetaOsmRef, Props>(function PetaOsmWeb(
  { initial, initialPin = null, onPick, style },
  ref,
) {
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const onPickRef = useRef(onPick);
  const [pin, setPin] = useState<LatLng | null>(initialPin);

  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  const html = useMemo(() => buildMapHtml(initial, initialPin), []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const handler = (ev: MessageEvent) => {
      try {
        const data = (typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data) as Partial<LatLng>;
        if (data && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
          const pos = { latitude: data.latitude, longitude: data.longitude };
          setPin(pos);
          onPickRef.current?.(pos);
        }
      } catch {
        // abaikan pesan non-JSON
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  useImperativeHandle(ref, () => ({
    pindahPin(pos, zoom = 17) {
      setPin(pos);
      frameRef.current?.contentWindow?.postMessage(
        JSON.stringify({ type: 'pin', latitude: pos.latitude, longitude: pos.longitude, zoom }),
        '*',
      );
    },
    hapusPin() {
      setPin(null);
      frameRef.current?.contentWindow?.postMessage(JSON.stringify({ type: 'clear' }), '*');
    },
  }));

  return (
    <View style={[styles.wrap, style]}>
      {React.createElement('iframe', {
        ref: frameRef,
        srcDoc: html,
        title: 'Peta lokasi pengiriman',
        style: { width: '100%', height: '100%', border: 0 },
      })}
      {pin && (
        <View style={styles.card} pointerEvents="none">
          <Text style={styles.text}>
            {pin.latitude.toFixed(6)}, {pin.longitude.toFixed(6)}
          </Text>
          <Text style={styles.hint}>Ketuk peta atau geser pin untuk menyesuaikan lokasi</Text>
        </View>
      )}
    </View>
  );
});

export default PetaOsmWeb;

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', backgroundColor: '#17171A', position: 'relative' },
  card: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 70,
    backgroundColor: 'rgba(15,15,17,0.88)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  text: { fontSize: 13, color: '#FFFFFF', fontWeight: '700' },
  hint: { fontSize: 11, color: '#9A9AA2', marginTop: 2 },
});
