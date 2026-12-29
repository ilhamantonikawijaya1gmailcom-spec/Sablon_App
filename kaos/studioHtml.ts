// Membangun satu halaman HTML mandiri berisi Studio Sablon lengkap:
// struktur dari katalog-kaos/index.html (bagian #studio), gaya STUDIO_CSS,
// skrip STUDIO_JS, serta aset (kaos, mask, SVG contoh, font) sebagai data URI.
// Modul ini sengaja tidak bergantung pada aset React Native agar bisa diuji mandiri.
import { FONT_FAMILJEN, FONT_INSTRUMENT, MASK_IMG, PRESET_SVG, SHIRT_IMG } from './studioAssets';
import { STUDIO_CSS } from './studioCss';
import { STUDIO_JS } from './studioJs';

type StudioPreset = { name: string; dark: string; light: string; base: number; w: number; h: number };

const PRESETS: Record<string, StudioPreset> = {
  'emblem-kolektif': {
    name: 'Emblem Kolektif',
    dark: PRESET_SVG['emblem-kolektif'].dark,
    light: PRESET_SVG['emblem-kolektif'].light,
    base: 250, w: 420, h: 420,
  },
  rimba: {
    name: 'Rimba Ekspedisi',
    dark: PRESET_SVG.rimba.dark,
    light: PRESET_SVG.rimba.light,
    base: 300, w: 560, h: 360,
  },
  'type-stack': {
    name: 'Tipografi 08',
    dark: PRESET_SVG['type-stack'].dark,
    light: PRESET_SVG['type-stack'].light,
    base: 250, w: 420, h: 400,
  },
};

// Metadata 8 warna kaos (sama dengan katalog-kaos/assets/data/colors.json & data/kaos.ts).
const STUDIO_COLORS = [
  { slug: 'putih', name: 'Putih', nameEn: 'White', hex: '#F6F5F2', swatch: '#F3F1EA' },
  { slug: 'hitam', name: 'Hitam', nameEn: 'Black', hex: '#1A1B1E', swatch: '#1E1F22' },
  { slug: 'navy-blue', name: 'Navy Blue', nameEn: 'Navy', hex: '#1C2C50', swatch: '#1F3057' },
  { slug: 'bright-red', name: 'Merah Cerah', nameEn: 'Bright Red', hex: '#D82B2E', swatch: '#D93434' },
  { slug: 'pastel-blue', name: 'Biru Pastel', nameEn: 'Pastel Blue', hex: '#A8C6E2', swatch: '#A9C8E5' },
  { slug: 'forest-green', name: 'Hijau Forest', nameEn: 'Forest Green', hex: '#1F4A36', swatch: '#24533D' },
  { slug: 'yellow', name: 'Kuning', nameEn: 'Yellow', hex: '#F2C230', swatch: '#F0C234' },
  { slug: 'light-grey', name: 'Abu Terang', nameEn: 'Light Grey', hex: '#C9CAC7', swatch: '#CACBC8' },
];

const FONTS_CSS = `@font-face{font-family:"Familjen Grotesk";font-weight:400 700;font-style:normal;font-display:swap;src:url(${FONT_FAMILJEN}) format("woff2");}\n@font-face{font-family:"Instrument Sans";font-weight:400 700;font-style:normal;font-display:swap;src:url(${FONT_INSTRUMENT}) format("woff2");}`;

const ICON_ROTATE = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 7.5A6.2 6.2 0 1 0 16 12"/><path d="M15.5 3.8v3.9h-3.9"/></svg>';
const ICON_SCALE = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 15 15 5M9 5h6v6"/></svg>';
const ICON_DOWNLOAD = '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3v10M5.5 9 10 13.5 14.5 9M4 16.5h12"/></svg>';
const ICON_RESET = '<svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10a6 6 0 1 1 1.8 4.3"/><path d="M4 5.5V10h4.5"/></svg>';

// Data yang ditanam ke halaman. initialColor menentukan kaos yang tampil pertama.
export function buildStudioHtml(initialColor?: string | null): string {
  const colors = STUDIO_COLORS.map((c) => ({
    slug: c.slug,
    name: c.name,
    hex: c.hex,
    swatch: c.swatch,
    image: SHIRT_IMG[c.slug],
  }));
  const data = {
    colors,
    presets: PRESETS,
    mask: MASK_IMG,
    initialColor: initialColor ?? 'putih',
  };
  const dataJson = JSON.stringify(data).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="id" class="is-embed">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light">
<title>Studio Sablon</title>
<style>${FONTS_CSS}${STUDIO_CSS}</style>
</head>
<body>
<main class="studio" id="studio">
  <div class="studio__head">
    <div>
      <p class="studio__kicker">Studio sablon &middot; pratinjau langsung</p>
      <h2>Tempel desain.<br><span>Lihat menyatu dengan kain.</span></h2>
    </div>
    <p class="studio__intro">Pilih warna kaos, impor gambar atau pakai desain contoh, lalu atur letaknya sesuka hati. Tinta dicampur ke kain dengan efek <em>multiply</em>, jadi terang-gelap dan lipatan kaos tetap terlihat.</p>
  </div>

  <div class="studio__grid">
    <div class="studio__preview">
      <figure class="mock" id="mock" role="img" aria-label="Pratinjau kaos polos" data-blend="multiply">
        <img class="mock__shirt" id="mock-shirt" alt="" draggable="false">
        <div class="mock__print" id="mock-print">
          <img class="mock__art" id="mock-art" alt="" draggable="false">
        </div>
        <div class="mock__ui" id="mock-ui" aria-hidden="true">
          <div class="frame" id="mock-frame">
            <span class="frame__handle frame__handle--rotate" data-handle="rotate">${ICON_ROTATE}</span>
            <span class="frame__handle frame__handle--scale" data-handle="scale">${ICON_SCALE}</span>
          </div>
        </div>
        <span class="mock__badge" id="mock-badge">Putih &middot; Multiply</span>
        <span class="mock__hint" id="mock-hint">Seret desain untuk memindahkan</span>
      </figure>
      <p class="studio__caption">
        <span class="studio__caption-dot" aria-hidden="true"></span>
        Pratinjau tampak depan. Seret desain untuk memindahkan, tarik bulatan sudut untuk ukuran, dan bulatan atas untuk memutar.
      </p>
    </div>

    <div class="studio__panel">
      <div class="step">
        <div class="step__head">
          <span class="step__num">01</span>
          <h3>Warna kaos</h3>
          <span class="step__value" id="color-value">Putih &middot; #F6F5F2</span>
        </div>
        <div class="colors" id="studio-colors" role="group" aria-label="Pilih warna kaos"></div>
      </div>

      <div class="step">
        <div class="step__head">
          <span class="step__num">02</span>
          <h3>Desain</h3>
          <span class="step__value" id="design-value">Emblem Kolektif</span>
        </div>
        <div class="designs" id="studio-designs" role="group" aria-label="Pilih desain contoh"></div>
        <div class="upload" id="upload-box">
          <button class="upload__pick" type="button" id="upload-pick" aria-label="Impor gambar desain dari perangkat">
            <span class="upload__thumb" id="upload-thumb" aria-hidden="true"></span>
            <span class="upload__text">
              <strong class="upload__title" id="upload-title">Impor gambar&hellip;</strong>
              <span class="upload__sub" id="upload-sub">PNG, JPG, WebP, SVG &middot; maks. 10 MB</span>
            </span>
          </button>
          <button class="upload__change" type="button" id="upload-change" hidden>Ganti</button>
          <button class="upload__clear" type="button" id="upload-clear" aria-label="Hapus gambar unggahan" hidden>&times;</button>
        </div>
        <p class="step__note">Latar putih pada JPG atau PNG menyatu dengan kain terang lewat Multiply. Untuk kain gelap, pakai PNG transparan bertinta terang agar menyatu dengan Screen.</p>
      </div>

      <div class="step">
        <div class="step__head">
          <span class="step__num">03</span>
          <h3>Penempatan</h3>
          <span class="step__value">di kanvas 800 &times; 800</span>
        </div>
        <div class="controls">
          <label class="control" for="range-scale">
            <span class="control__label">Ukuran <output id="scale-out" for="range-scale">100%</output></span>
            <input class="range" id="range-scale" type="range" min="30" max="200" step="1" value="100">
          </label>
          <label class="control" for="range-rot">
            <span class="control__label">Rotasi <output id="rot-out" for="range-rot">0&deg;</output></span>
            <input class="range" id="range-rot" type="range" min="-180" max="180" step="1" value="0">
          </label>
          <label class="control" for="range-x">
            <span class="control__label">Horizontal <output id="x-out" for="range-x">50%</output></span>
            <input class="range" id="range-x" type="range" min="80" max="720" step="1" value="400">
          </label>
          <label class="control" for="range-y">
            <span class="control__label">Vertikal <output id="y-out" for="range-y">39%</output></span>
            <input class="range" id="range-y" type="range" min="100" max="680" step="1" value="310">
          </label>
        </div>
        <div class="controls__foot">
          <button class="btn btn--small" type="button" id="btn-reset">${ICON_RESET} Atur ulang penempatan</button>
        </div>
      </div>

      <div class="step">
        <div class="step__head">
          <span class="step__num">04</span>
          <h3>Efek tinta</h3>
          <span class="step__value" id="ink-value">Otomatis</span>
        </div>
        <div class="segmented" id="blend-group" role="group" aria-label="Mode campuran tinta"></div>
        <p class="step__note" id="blend-note" aria-live="polite">Kain terang: tinta dicampur dengan Multiply sehingga bayangan dan lipatan kain menembus desain.</p>
        <label class="control control--ink" for="range-opacity">
          <span class="control__label">Kepekatan tinta <output id="opacity-out" for="range-opacity">92%</output></span>
          <input class="range" id="range-opacity" type="range" min="30" max="100" step="1" value="92">
        </label>
      </div>

      <div class="studio__actions">
        <button class="btn btn--primary" type="button" id="btn-download">${ICON_DOWNLOAD} Unduh PNG 800 &times; 800</button>
        <button class="btn btn--ghost" type="button" id="btn-remove">Lepas desain</button>
      </div>
      <p class="studio__status" id="studio-status" role="status" aria-live="polite"></p>
    </div>
  </div>
</main>
<script>window.__KAOS_DATA__ = ${dataJson};</script>
<script>${STUDIO_JS}</script>
</body>
</html>`;
}
