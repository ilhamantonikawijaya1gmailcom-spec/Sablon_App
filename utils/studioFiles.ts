// Operasi berkas Studio Sablon untuk native (Android/iOS).
// Versi web ada di studioFiles.web.ts.
// Catatan: SDK 58 menghapus modul native expo-file-system/legacy, jadi semua
// operasi berkas memakai API baru (File, Directory, Paths).
import type { DocumentPickerAsset } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const MIME_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};

const SUPPORTED_IMAGE_MIME = /^image\/(png|jpeg|webp|svg\+xml)$/;

export function guessMime(name?: string | null): string {
  const ext = (name || '').toLowerCase().split('.').pop() || '';
  return MIME_BY_EXT[ext] || 'application/octet-stream';
}

// Samakan MIME dari picker (mis. "image/jpg", huruf besar, atau kosong) menjadi MIME yang dikenali browser.
export function normalizeImageMime(mimeType?: string | null, name?: string | null): string | null {
  const raw = (mimeType || '').trim().toLowerCase();
  if (raw === 'image/jpg' || raw === 'image/pjpeg' || raw === 'image/x-png') {
    return raw === 'image/x-png' ? 'image/png' : 'image/jpeg';
  }
  if (SUPPORTED_IMAGE_MIME.test(raw)) return raw;
  const byExt = guessMime(name);
  return SUPPORTED_IMAGE_MIME.test(byExt) ? byExt : null;
}

// Cadangan bila MIME dari picker tidak dikenal: tebak dari beberapa byte awal base64.
function sniffImageMime(base64: string): string | null {
  if (base64.startsWith('iVBORw0KGgo')) return 'image/png';
  if (base64.startsWith('/9j/')) return 'image/jpeg';
  if (base64.startsWith('UklGR')) return 'image/webp';
  if (/^\s*(<\?xml|<svg)/i.test(base64)) return 'image/svg+xml';
  return null;
}

function dataUrlBase64(dataUrl: string): string {
  const comma = dataUrl.indexOf(',');
  return comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
}

// Baca berkas yang dipilih menjadi data URL; SVG juga dikembalikan sebagai teks untuk membaca viewBox.
export async function readPickedAsset(
  asset: DocumentPickerAsset,
): Promise<{ dataUrl: string; svgText: string | null }> {
  const file = new File(asset.uri);
  const base64 = await file.base64();
  let mime = normalizeImageMime(asset.mimeType, asset.name);
  if (!mime) mime = sniffImageMime(base64);
  if (!mime) throw new Error('unsupported-image');
  const isSvg = mime === 'image/svg+xml';
  const svgText = isSvg ? await file.text() : null;
  return { dataUrl: `data:${mime};base64,${base64}`, svgText };
}

// Tulis isi base64 ke sebuah File baru (buat folder induk bila perlu).
async function writeBase64(dir: Directory, filename: string, base64: string): Promise<File> {
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const target = new File(dir, filename);
  if (target.exists) target.delete();
  target.create({ intermediates: true, overwrite: true });
  await target.write(base64, { encoding: 'base64' });
  return target;
}

// Simpan pratinjau pesanan (JPG 800 × 800) ke dokumen aplikasi agar tidak ikut hilang.
export async function saveOrderPreview(dataUrl: string, filename: string): Promise<string> {
  const target = await writeBase64(
    new Directory(Paths.document, 'mockups'),
    `${Date.now()}-${filename}`,
    dataUrlBase64(dataUrl),
  );
  return target.uri;
}

// Tulis PNG ke folder cache lalu buka lembar berbagi sistem (Simpan ke Galeri/Berkas).
export async function downloadPng(dataUrl: string, filename: string): Promise<void> {
  const target = await writeBase64(new Directory(Paths.cache), filename, dataUrlBase64(dataUrl));
  if (!(await Sharing.isAvailableAsync())) throw new Error('sharing-unavailable');
  await Sharing.shareAsync(target.uri, {
    mimeType: 'image/png',
    dialogTitle: 'Unduh PNG',
    UTI: 'public.png',
  });
}
