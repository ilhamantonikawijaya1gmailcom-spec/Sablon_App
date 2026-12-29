import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Btn from '@/components/Btn';
import KaosStudio from '@/components/KaosStudio';
import { useDraft } from '@/context/DraftContext';
import { getKaosColor } from '@/data/kaos';
import { SHIRT_TYPE_LABEL } from '@/types/shirt';
import type { KaosStudioHandle, StudioState, StudioToHost } from '@/types/studio';
import { downloadPng, normalizeImageMime, readPickedAsset, saveOrderPreview } from '@/utils/studioFiles';
import { parseSvgSize } from '@/utils/svgSize';
import { C, s } from '@/utils/theme';

const MAX_CUSTOM_BYTES = 10 * 1024 * 1024;

// Layar Studio Sablon: WebView (native) / iframe (web) berisi halaman studio mandiri,
// plus bilah bawah untuk konfirmasi desain. Ekspor pratinjau & unduhan PNG lewat jembatan pesan.
export default function MockupEditorScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { draft, update } = useDraft();
  const studioRef = useRef<KaosStudioHandle>(null);
  const pickingRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [studio, setStudio] = useState<StudioState | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const send = useCallback((cmd: Parameters<KaosStudioHandle['send']>[0]) => {
    studioRef.current?.send(cmd);
  }, []);

  const pickCustom = useCallback(async () => {
    if (pickingRef.current) return;
    pickingRef.current = true;
    try {
      const res = await DocumentPicker.getDocumentAsync({
        // "image/*" lebih andal di berbagai file manager Android/iOS; format tetap divalidasi di bawah.
        type: 'image/*',
        // Di Expo Go, berkas hasil salinan cache DocumentPicker berada di luar sandbox
        // pengalaman sehingga ditolak expo-file-system ("Missing READ permission").
        // Baca langsung dari URI yang diberikan picker (content:// di Android).
        copyToCacheDirectory: false,
        multiple: false,
      });
      if (res.canceled) return;
      const asset = res.assets?.[0];
      if (!asset) return;

      const name = asset.name || 'gambar';
      if (!normalizeImageMime(asset.mimeType, asset.name)) {
        send({ cmd: 'status', text: 'Format tidak didukung. Gunakan PNG, JPG, WebP, atau SVG.', kind: 'error' });
        return;
      }
      if (asset.size && asset.size > MAX_CUSTOM_BYTES) {
        send({ cmd: 'status', text: 'Ukuran berkas melebihi 10 MB. Pilih gambar yang lebih kecil.', kind: 'error' });
        return;
      }

      const { dataUrl, svgText } = await readPickedAsset(asset);
      const dims = parseSvgSize(svgText);
      send({ cmd: 'set-custom', name, dataUrl, width: dims.width, height: dims.height });
    } catch (e) {
      console.warn('[pickCustom] gagal:', e instanceof Error ? `${e.name}: ${e.message}` : String(e));
      send({
        cmd: 'status',
        text: 'Gagal membaca berkas. Coba pilih gambar lain.',
        kind: 'error',
      });
    } finally {
      pickingRef.current = false;
    }
  }, [send]);

  const handleExported = useCallback(
    async (msg: Extract<StudioToHost, { type: 'exported' }>) => {
      try {
        if (msg.purpose === 'order') {
          if (!msg.ok || !msg.dataUrl || !msg.state || !msg.state.design) {
            setErr(
              msg.error === 'no-design'
                ? 'Tempel desain dulu sebelum melanjutkan.'
                : 'Pratinjau gagal dibuat. Coba lagi.',
            );
            return;
          }
          const st = msg.state;
          const design = st.design;
          if (!design) {
            setErr('Desain belum siap. Coba lagi.');
            return;
          }
          const filename =
            msg.filename || `kaos-${st.color.slug}-${design.id || 'desain'}.jpg`;
          // Native: simpan JPG ke dokumen aplikasi agar bisa ditampilkan di daftar pesanan.
          // Web: cukup data URL (disimpan di penyimpanan lokal bersama pesanan).
          const previewUri =
            Platform.OS === 'web' ? msg.dataUrl : await saveOrderPreview(msg.dataUrl, filename);

          update({
            previewUri,
            design: {
              id: design.id,
              kind: design.kind,
              name: design.name,
              inkMode: st.ink.mode,
              inkLabel: st.ink.label,
              inkBlend: st.ink.blend,
              x: st.x,
              y: st.y,
              scale: st.scale,
              rot: st.rot,
              opacity: st.opacity,
              base: design.base,
              width: design.w,
              height: design.h,
              filename,
            },
          });
          setErr('');
          router.push('/order-confirmation');
          return;
        }

        // purpose === 'download'
        if (!msg.ok || !msg.dataUrl) {
          setErr(
            msg.error === 'no-design'
              ? 'Tempel desain dulu sebelum mengunduh PNG.'
              : 'PNG gagal dibuat. Coba lagi.',
          );
          return;
        }
        const filename = msg.filename || 'kaos-sablon.png';
        await downloadPng(msg.dataUrl, filename);
        setErr('');
        send({ cmd: 'status', text: `PNG 800 × 800 siap: ${filename}`, kind: 'ok' });
      } catch {
        setErr(
          msg.purpose === 'download'
            ? 'Gagal mengunduh PNG. Coba lagi.'
            : 'Gagal menyimpan pratinjau. Coba lagi.',
        );
      } finally {
        setBusy(false);
      }
    },
    [router, send, update],
  );

  const onMessage = useCallback(
    (msg: StudioToHost) => {
      switch (msg.type) {
        case 'ready':
          setReady(true);
          setStudio(msg.state);
          break;
        case 'state':
          setStudio(msg.state);
          break;
        case 'pick':
          void pickCustom();
          break;
        case 'exported':
          void handleExported(msg);
          break;
        default:
          break;
      }
    },
    [handleExported, pickCustom],
  );

  const colorInfo = draft.color ? getKaosColor(draft.color) : undefined;
  if (!colorInfo || !draft.type || !draft.size) {
    return (
      <View style={[s.screen, s.pad, { justifyContent: 'center' }]}>
        <Text style={s.h2}>Data kaos belum lengkap</Text>
        <Text style={[s.sub, { marginBottom: 8 }]}>
          Pilih warna, potongan, dan ukuran di Katalog Kaos terlebih dahulu sebelum membuka Studio Sablon.
        </Text>
        <Btn title="Kembali ke Katalog Kaos" onPress={() => router.replace('/shirt-selection')} />
      </View>
    );
  }

  const canConfirm = ready && !busy && !!studio?.hasDesign;

  const confirm = () => {
    if (busy) return;
    if (!studio?.hasDesign) {
      setErr('Tempel desain dulu sebelum melanjutkan.');
      return;
    }
    setErr('');
    setBusy(true);
    // Pratinjau pesanan dibuat 800 × 800 dalam JPG agar hemat penyimpanan.
    send({ cmd: 'export', purpose: 'order', format: 'jpeg', quality: 0.86 });
  };

  return (
    <View style={s.screen}>
      <View style={styles.stage}>
        <KaosStudio ref={studioRef} initialColor={draft.color} onMessage={onMessage} />
        {!ready && (
          <View style={styles.loading} pointerEvents="none">
            <ActivityIndicator size="large" color={C.accent} />
            <Text style={styles.loadingText}>Menyiapkan Studio Sablon…</Text>
          </View>
        )}
      </View>

      <View style={[styles.bar, { paddingBottom: 14 + insets.bottom }]}>
        <View style={styles.barInfo}>
          <Text style={styles.barTitle} numberOfLines={1}>
            {studio?.design ? studio.design.name : `Kaos ${colorInfo.name}`}
          </Text>
          <Text style={styles.barSub} numberOfLines={1}>
            Kaos {colorInfo.name} · {SHIRT_TYPE_LABEL[draft.type]} · {draft.size}
            {studio?.hasDesign ? ` · ${studio.ink.label}` : ' · polos'}
          </Text>
          {!!err && (
            <Text style={styles.err} numberOfLines={2}>
              {err}
            </Text>
          )}
        </View>
        <Pressable
          onPress={confirm}
          disabled={!canConfirm}
          accessibilityRole="button"
          accessibilityLabel="Lanjut Konfirmasi pesanan"
          style={({ pressed }) => [
            styles.confirmBtn,
            !canConfirm && styles.confirmBtnDisabled,
            pressed && canConfirm && { opacity: 0.85 },
          ]}
        >
          {busy ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.confirmText}>Lanjut Konfirmasi</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, minHeight: 0 },
  loading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#efece5',
  },
  loadingText: { color: '#3d3933', fontSize: 13, fontWeight: '600' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 12,
    paddingHorizontal: 16,
    backgroundColor: C.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.line,
  },
  barInfo: { flex: 1, minWidth: 0 },
  barTitle: { color: C.text, fontSize: 14.5, fontWeight: '700' },
  barSub: { color: C.sub, fontSize: 12, marginTop: 2 },
  err: { color: '#FF6B6B', fontSize: 12, marginTop: 4 },
  confirmBtn: {
    minWidth: 132,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: C.accent,
  },
  confirmBtnDisabled: { opacity: 0.4 },
  confirmText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
