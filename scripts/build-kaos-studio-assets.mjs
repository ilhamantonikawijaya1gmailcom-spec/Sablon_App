// Membangkitkan kaos/studioAssets.ts dari berkas asli di assets/kaos.
// Studio Sablon berjalan di dalam WebView (native) / iframe (web) sebagai satu
// halaman HTML mandiri, jadi gambar, SVG contoh, dan font disematkan sebagai data URI.
//
// Jalankan ulang setelah mengganti aset:  node scripts/build-kaos-studio-assets.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const kaosDir = join(root, 'assets', 'kaos');

const SLUGS = ['putih', 'hitam', 'navy-blue', 'bright-red', 'pastel-blue', 'forest-green', 'yellow', 'light-grey'];
const PRESETS = ['emblem-kolektif', 'rimba', 'type-stack'];

const dataUri = (relPath, mime) => {
  const base64 = readFileSync(join(kaosDir, relPath)).toString('base64');
  return `data:${mime};base64,${base64}`;
};

const out = [];
out.push('// AUTO-GENERATED oleh scripts/build-kaos-studio-assets.mjs — jangan diedit manual.');
out.push('// Sumber: assets/kaos (port dari katalog-kaos). Jalankan ulang: node scripts/build-kaos-studio-assets.mjs');
out.push('');
out.push('export const SHIRT_IMG: Record<string, string> = {');
for (const slug of SLUGS) out.push(`  '${slug}': '${dataUri(`img/${slug}.jpg`, 'image/jpeg')}',`);
out.push('};');
out.push('');
out.push(`export const MASK_IMG = '${dataUri('img/mask-kaos.png', 'image/png')}';`);
out.push('');
out.push('export const PRESET_SVG: Record<string, { dark: string; light: string }> = {');
for (const id of PRESETS) {
  out.push(`  '${id}': {`);
  out.push(`    dark: '${dataUri(`designs/${id}.svg`, 'image/svg+xml')}',`);
  out.push(`    light: '${dataUri(`designs/${id}-terang.svg`, 'image/svg+xml')}',`);
  out.push('  },');
}
out.push('};');
out.push('');
out.push(`export const FONT_FAMILJEN = '${dataUri('fonts/familjen-grotesk.woff2', 'font/woff2')}';`);
out.push(`export const FONT_INSTRUMENT = '${dataUri('fonts/instrument-sans.woff2', 'font/woff2')}';`);
out.push('');

mkdirSync(join(root, 'kaos'), { recursive: true });
const target = join(root, 'kaos', 'studioAssets.ts');
writeFileSync(target, out.join('\n'), 'utf8');
console.log(`Wrote ${target} (${(out.join('\n').length / 1024).toFixed(0)} KB)`);
