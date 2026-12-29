export type SvgDims = { width?: number; height?: number };

// Membaca ukuran SVG dari atribut width/height, atau dari viewBox bila atribut tidak ada.
// Dipakai saat mengimpor SVG (terutama di WebView yang tidak selalu mengisi naturalWidth).
export function parseSvgSize(svgText: string | null): SvgDims {
  if (!svgText) return {};
  const tag = /<svg\b[^>]*>/i.exec(svgText)?.[0] ?? '';
  if (!tag) return {};

  const attr = (name: string) => new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, 'i').exec(tag)?.[1];
  const num = (value: string | undefined) => {
    if (!value) return undefined;
    const n = parseFloat(value);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };

  let width = num(attr('width'));
  let height = num(attr('height'));

  if (!width || !height) {
    const vb = attr('viewBox');
    if (vb) {
      const parts = vb.trim().split(/[\s,]+/).map(Number);
      if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
        width = width || parts[2];
        height = height || parts[3];
      }
    }
  }

  return { width, height };
}
