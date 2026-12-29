import React, { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  WebView as RNWebView,
  type WebViewMessageEvent,
  type WebViewProps,
} from 'react-native-webview';
import { buildMapHtml, type LatLng } from './petaOsmHtml';

// react-native-webview 14 mengetik kelas WebView dengan generic default `undefined` yang
// bentrok dengan tipe React 19; bungkus dengan tipe eksplisit yang kita butuhkan saja.
type WebViewHandle = { injectJavaScript: (script: string) => void };
const WebView = RNWebView as unknown as React.ComponentType<
  WebViewProps & { ref?: React.Ref<WebViewHandle> }
>;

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

// Peta OpenStreetMap interaktif (Leaflet di dalam WebView). Tanpa API key & tanpa kartu kredit.
// Ketuk peta / geser pin -> koordinat dikirim ke aplikasi lewat postMessage.
const PetaOsm = forwardRef<PetaOsmRef, Props>(function PetaOsm(
  { initial, initialPin = null, onPick, style },
  ref,
) {
  const webRef = useRef<WebViewHandle>(null);
  const [pin, setPin] = useState<LatLng | null>(initialPin);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  // HTML dibuat sekali saja agar WebView tidak memuat ulang peta setiap kali parent re-render.
  const html = useMemo(() => buildMapHtml(initial, initialPin), []); // eslint-disable-line react-hooks/exhaustive-deps

  useImperativeHandle(ref, () => ({
    pindahPin(pos, zoom = 17) {
      setPin(pos);
      webRef.current?.injectJavaScript(
        `pasangPin(${pos.latitude}, ${pos.longitude}, ${zoom}); true;`,
      );
    },
    hapusPin() {
      setPin(null);
      webRef.current?.injectJavaScript('hapusPin(); true;');
    },
  }));

  const handleMessage = (e: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(e.nativeEvent.data) as Partial<LatLng>;
      if (typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        const pos = { latitude: data.latitude, longitude: data.longitude };
        setPin(pos);
        onPick?.(pos);
      }
    } catch {
      // abaikan pesan non-JSON (mis. dari skrip Leaflet)
    }
  };

  return (
    <View style={[styles.wrap, style]}>
      <WebView
        ref={webRef}
        source={{ html }}
        originWhitelist={['*']}
        onMessage={handleMessage}
        onLoadEnd={() => setLoading(false)}
        onError={() => {
          setLoading(false);
          setFailed(true);
        }}
        javaScriptEnabled
        domStorageEnabled
        style={styles.web}
      />
      {loading && !failed && (
        <View style={styles.center} pointerEvents="none">
          <ActivityIndicator color="#FF4D3D" />
          <Text style={styles.loadingText}>Memuat peta OpenStreetMap...</Text>
        </View>
      )}
      {failed && (
        <View style={styles.center}>
          <Text style={styles.errorText}>Peta gagal dimuat. Periksa koneksi internet lalu coba lagi.</Text>
        </View>
      )}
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

export default PetaOsm;

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', backgroundColor: '#17171A' },
  web: { flex: 1, backgroundColor: '#e5e7eb' },
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: '#17171A',
  },
  loadingText: { color: '#9A9AA2', fontSize: 13, marginTop: 8 },
  errorText: { color: '#FF6B6B', fontSize: 13, textAlign: 'center' },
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
