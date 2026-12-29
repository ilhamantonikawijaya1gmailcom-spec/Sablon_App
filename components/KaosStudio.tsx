import React, { forwardRef, useCallback, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { buildStudioHtml } from '@/kaos/studioHtml';
import type { KaosStudioHandle, KaosStudioProps, StudioCommand, StudioToHost } from '@/types/studio';

// Studio Sablon native: halaman HTML mandiri (aset disematkan sebagai data URI)
// di dalam WebView, lalu berkomunikasi lewat postMessage ReactNativeWebView.
const KaosStudio = forwardRef<KaosStudioHandle, KaosStudioProps>(function KaosStudio(
  { initialColor, onMessage },
  ref,
) {
  const html = useMemo(() => buildStudioHtml(initialColor), [initialColor]);
  // Objek source harus stabil: jika dibuat ulang tiap render, WebView Android memuat
  // ulang HTML setiap kali state host berubah (mis. saat desain digeser) sehingga
  // studio tampak "refreshing" terus dan desain kembali ke awal.
  const source = useMemo(() => ({ html, baseUrl: 'about:blank' }), [html]);
  const webRef = useRef<WebView<object>>(null);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  const send = useCallback((cmd: StudioCommand) => {
    // injectJavaScript butuh ekspresi terakhir `true;` agar tidak memicu peringatan di iOS.
    const js = `window.__kaosReceive && window.__kaosReceive(${JSON.stringify(cmd)}); true;`;
    webRef.current?.injectJavaScript(js);
  }, []);

  useImperativeHandle(ref, () => ({ send }), [send]);

  const handleMessage = useCallback((event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data) as StudioToHost;
      if (data && typeof data === 'object' && typeof (data as { type?: unknown }).type === 'string') {
        onMessageRef.current(data);
      }
    } catch {
      // Pesan non-JSON dari halaman diabaikan.
    }
  }, []);

  return (
    <WebView<object>
      ref={webRef}
      source={source}
      originWhitelist={['*']}
      onMessage={handleMessage}
      onLoadEnd={() => send({ cmd: 'hello' })}
      style={styles.web}
      containerStyle={styles.container}
      javaScriptEnabled
      domStorageEnabled={false}
      setSupportMultipleWindows={false}
      allowFileAccess={false}
      allowFileAccessFromFileURLs={false}
      allowUniversalAccessFromFileURLs={false}
      androidLayerType="hardware"
      overScrollMode="never"
      bounces={false}
      showsVerticalScrollIndicator={false}
    />
  );
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#efece5' },
  web: { flex: 1, backgroundColor: '#efece5' },
});

export default KaosStudio;
