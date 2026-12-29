// Operasi berkas Studio Sablon untuk web (browser).
// Versi native ada di studioFiles.ts.
import type { DocumentPickerAsset } from 'expo-document-picker';

const MIME_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};

export function guessMime(name?: string | null): string {
  const ext = (name || '').toLowerCase().split('.').pop() || '';
  return MIME_BY_EXT[ext] || 'application/octet-stream';
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('read-failed'));
    reader.readAsDataURL(blob);
  });
}

// Baca berkas yang dipilih menjadi data URL; SVG juga dikembalikan sebagai teks untuk membaca viewBox.
export async function readPickedAsset(
  asset: DocumentPickerAsset,
): Promise<{ dataUrl: string; svgText: string | null }> {
  const name = asset.name || '';
  const mime = (asset.mimeType || (asset.file && asset.file.type) || guessMime(name)).toLowerCase();
  const isSvg = mime === 'image/svg+xml' || /\.svg$/i.test(name);
  const file = asset.file;
  const blob: Blob = file ?? (await (await fetch(asset.uri)).blob());
  const raw = await blobToDataUrl(blob);
  const comma = raw.indexOf(',');
  const dataUrl = `data:${isSvg ? 'image/svg+xml' : mime};base64,${raw.slice(comma + 1)}`;
  const svgText = isSvg ? await blob.text() : null;
  return { dataUrl, svgText };
}

// Di web pratinjau cukup disimpan sebagai data URL di penyimpanan lokal.
export async function saveOrderPreview(dataUrl: string): Promise<string> {
  return dataUrl;
}

// Unduh PNG lewat tautan <a download>.
export async function downloadPng(dataUrl: string, filename: string): Promise<void> {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
