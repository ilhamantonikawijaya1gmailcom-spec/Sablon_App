// Document Picker — Device Access Modul 5
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { C, F, R, s } from '../utils/theme';

const FORMAT_TEXT = 'PNG, JPG, WebP, GIF, BMP & lainnya';
const IMAGE_EXT = /\.(png|jpe?g|jfif|webp|gif|bmp|heic|heif|avif|tiff?)$/i;

// Sebagian file manager mengirim mimeType kosong / application/octet-stream untuk file gambar,
// jadi selain mimeType "image/*" kita cek juga ekstensi nama file / URI sebagai cadangan.
const isImageAsset = (mimeType?: string | null, name?: string | null, uri?: string | null) => {
  const mime = (mimeType ?? '').toLowerCase();
  if (mime.startsWith('image/')) return true;
  if (!mime || mime === 'application/octet-stream') {
    return IMAGE_EXT.test(name ?? '') || IMAGE_EXT.test(uri ?? '');
  }
  return false;
};

// Membaca dimensi gambar (picker tidak memberi width/height).
// Sekaligus memastikan format gambar benar-benar bisa dibaca oleh perangkat.
const getImageSize = (uri: string) =>
  new Promise<{ w: number; h: number }>((resolve, reject) => {
    Image.getSize(uri, (w, h) => resolve({ w, h }), (e) => reject(e));
  });

export default function DesignUploader({ uri, size, onPicked, onClear }: {
  uri: string | null; size?: { w: number; h: number } | null;
  onPicked: (uri: string, w: number, h: number) => void;
  onClear?: () => void;
}) {
  const [error, setError] = useState('');
  const pick = async () => {
    setError('');
    try {
      // 1) buka file picker sistem — "image/*" agar semua format gambar (PNG, JPG, WebP, GIF, BMP, HEIC, dll.) bisa dipilih
      const res = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        copyToCacheDirectory: true,
        multiple: false,
        base64: false,
      });
      // 2) batal?
      if (res.canceled) return;
      // 3) ambil file terpilih
      const a = res.assets?.[0];
      if (!a?.uri) return setError('File tidak dapat dibaca. Coba pilih file lain.');
      // 4) pastikan file berupa gambar
      if (!isImageAsset(a.mimeType, a.name, a.uri)) {
        return setError('File bukan gambar. Pilih file gambar seperti PNG, JPG, WebP, GIF, atau BMP.');
      }
      // 5) baca dimensi gambar lalu kirim ke parent
      try {
        const { w, h } = await getImageSize(a.uri);
        if (!w || !h) throw new Error('Ukuran gambar kosong');
        onPicked(a.uri, w, h);
      } catch {
        setError('Gambar tidak dapat dibaca. Coba format PNG, JPG, WebP, GIF, atau BMP.');
      }
    } catch {
      setError('Gagal membuka file picker. Coba lagi.');
    }
  };
  const fileName = uri ? uri.split('/').pop()?.split('?')[0] ?? 'Desain' : null;
  return (
    <View>
      <Pressable
        onPress={pick}
        style={({ pressed }) => [st.drop, pressed && { opacity: 0.75 }]}
        accessibilityRole="button"
        accessibilityLabel="Pilih file desain"
      >
        <View style={st.iconWrap}>
          <Feather name="upload" size={20} color={C.ink} />
        </View>
        <Text style={st.dropTitle}>{uri ? 'Ganti File Desain' : 'Pilih File Desain'}</Text>
        <Text style={st.dropSub}>{FORMAT_TEXT}</Text>
      </Pressable>
      {!!error && <Text style={s.err}>{error}</Text>}
      {uri && (
        <View style={st.preview}>
          <View style={st.previewBox}>
            <Image source={{ uri }} style={st.previewImg} resizeMode="contain" />
          </View>
          <View style={st.previewMeta}>
            <Text style={s.label}>Pratinjau Desain</Text>
            <Text style={st.fileName} numberOfLines={1}>{fileName}</Text>
            {size ? <Text style={s.monoMuted}>{size.w} × {size.h} px</Text> : null}
            {!!onClear && (
              <Pressable
                onPress={onClear}
                hitSlop={8}
                style={st.clearBtn}
                accessibilityRole="button"
                accessibilityLabel="Hapus desain sisi ini"
              >
                <Text style={st.clearTxt}>HAPUS DESAIN</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  drop: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: C.lineLight,
    borderRadius: R.media,
    paddingVertical: 36,
    paddingHorizontal: 24,
    alignItems: 'center',
    backgroundColor: C.paperAlt,
    marginBottom: 16,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: C.lineLight,
    backgroundColor: C.paper,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  dropTitle: { fontFamily: F.semibold, fontSize: 15, color: C.ink, marginBottom: 4 },
  dropSub: { fontFamily: F.mono, fontSize: 10.5, letterSpacing: 1.2, color: C.muted, textAlign: 'center' },
  preview: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.lineLight,
    paddingVertical: 16,
    marginBottom: 16,
  },
  previewBox: {
    width: 112,
    height: 112,
    backgroundColor: C.paperAlt,
    borderRadius: R.media,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  previewImg: { width: 112, height: 112 },
  previewMeta: { flex: 1, gap: 4 },
  fileName: { fontFamily: F.medium, fontSize: 13, color: C.ink },
  clearBtn: { alignSelf: 'flex-start', minHeight: 28, justifyContent: 'center', marginTop: 2 },
  clearTxt: {
    fontFamily: F.mono,
    fontSize: 10,
    letterSpacing: 1.2,
    color: C.accent,
  },
});
