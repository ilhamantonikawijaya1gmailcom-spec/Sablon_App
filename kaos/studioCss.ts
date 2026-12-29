// Gaya halaman Studio Sablon yang disematkan di WebView/iframe.
// Diadaptasi dari katalog-kaos/styles.css (bagian studio + token + tombol).
export const STUDIO_CSS = String.raw`
:root {
  --paper: #efece5;
  --paper-soft: #e6e1d7;
  --ink: #1a1815;
  --ink-soft: #3d3933;
  --muted: #716b60;
  --line: rgba(26, 24, 21, 0.14);
  --accent: #bf422d;
  --pad: 16px;
  --ease-out: cubic-bezier(0.2, 0.7, 0.2, 1);
  --font-display: "Familjen Grotesk", "Segoe UI", system-ui, sans-serif;
  --font-body: "Instrument Sans", "Segoe UI", system-ui, sans-serif;
}

*, *::before, *::after { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; background: var(--paper); }
body {
  margin: 0;
  min-width: 280px;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--font-body);
  font-size: 16px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}

button, input { font-family: inherit; }

.studio {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 18px var(--pad) 32px;
}

.studio__head {
  margin-bottom: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
}
.studio__kicker {
  margin: 0 0 8px;
  color: var(--accent);
  font-size: 11.5px;
  font-weight: 650;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.studio__head h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.65rem, 5.2vw, 2.8rem);
  font-weight: 650;
  line-height: 0.98;
  letter-spacing: -0.045em;
  text-wrap: balance;
}
.studio__head h2 span {
  color: #93897b;
  font-weight: 500;
}
.studio__intro {
  max-width: 54ch;
  margin: 10px 0 0;
  color: var(--ink-soft);
  font-size: 13.5px;
  line-height: 1.55;
  text-wrap: pretty;
}
.studio__intro em { color: var(--ink); font-style: normal; font-weight: 650; }

.studio__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 22px;
}

.studio__preview { min-width: 0; width: 100%; max-width: 640px; margin: 0 auto; }

/* Kanvas pratinjau */
.mock {
  --x: 50%;
  --y: 38.75%;
  --w: 31.25%;
  --rot: 0deg;
  --ar: 1;
  --ink-opacity: 0.92;
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  margin: 0;
  overflow: hidden;
  border-radius: 6px;
  background: #bdb7ac;
  isolation: isolate;
  user-select: none;
  -webkit-user-select: none;
}
.mock__shirt {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
  -webkit-user-drag: none;
}
.mock__print {
  position: absolute;
  inset: 0;
  opacity: var(--ink-opacity);
  pointer-events: none;
  mix-blend-mode: multiply;
  -webkit-mask-image: var(--mask);
  mask-image: var(--mask);
  -webkit-mask-position: center;
  mask-position: center;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
}
.mock[data-blend="screen"] .mock__print { mix-blend-mode: screen; }
.mock[data-blend="normal"] .mock__print { mix-blend-mode: normal; }
.mock.is-empty .mock__print,
.mock.is-empty .mock__ui { display: none; }

.mock__art {
  position: absolute;
  left: var(--x);
  top: var(--y);
  display: block;
  width: var(--w);
  height: auto;
  transform: translate(-50%, -50%) rotate(var(--rot));
  transform-origin: 50% 50%;
  pointer-events: none;
  -webkit-user-drag: none;
}
.mock__ui { position: absolute; inset: 0; pointer-events: none; }

.frame {
  position: absolute;
  left: var(--x);
  top: var(--y);
  width: var(--w);
  aspect-ratio: var(--ar);
  transform: translate(-50%, -50%) rotate(var(--rot));
  transform-origin: 50% 50%;
  border: 1px solid rgba(255, 255, 255, 0.92);
  box-shadow: 0 0 0 1px rgba(26, 24, 21, 0.42), 0 0 0 4px rgba(246, 243, 237, 0.16);
  pointer-events: auto;
  cursor: move;
  touch-action: none;
  transition: box-shadow 0.2s ease;
}
.mock.is-dragging .frame {
  cursor: grabbing;
  box-shadow: 0 0 0 1px rgba(26, 24, 21, 0.62), 0 0 0 5px rgba(246, 243, 237, 0.32);
}
.frame__handle {
  position: absolute;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid rgba(26, 24, 21, 0.35);
  border-radius: 50%;
  background: #f8f5ef;
  color: var(--ink);
  box-shadow: 0 2px 7px rgba(0, 0, 0, 0.24);
  cursor: grab;
  touch-action: none;
  transition: background 0.18s ease, color 0.18s ease;
}
.frame__handle svg { display: block; pointer-events: none; }
.frame__handle:hover { background: var(--ink); color: var(--paper); }
.frame__handle--rotate { left: 50%; top: 0; transform: translate(-50%, -50%); }
.frame__handle--scale { right: 0; bottom: 0; transform: translate(50%, 50%); cursor: nwse-resize; }

.mock__badge,
.mock__hint {
  position: absolute;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: calc(100% - 24px);
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(246, 243, 237, 0.9);
  color: var(--ink);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.01em;
  white-space: nowrap;
  pointer-events: none;
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
}
.mock__badge { left: 12px; top: 12px; }
.mock__hint { left: 12px; bottom: 12px; padding: 6px 9px; color: var(--ink-soft); font-size: 11px; font-weight: 500; }

.studio__caption {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin: 10px 2px 0;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.5;
  text-wrap: pretty;
}
.studio__caption-dot {
  flex: none;
  width: 8px;
  height: 8px;
  margin-top: 5px;
  border-radius: 50%;
  background: var(--accent);
}

/* Panel kontrol */
.studio__panel { min-width: 0; border-top: 1px solid var(--line); }

.step { padding: 16px 0 18px; border-bottom: 1px solid var(--line); }
.step__head { display: flex; align-items: baseline; gap: 10px; margin-bottom: 12px; }
.step__num {
  flex: none;
  color: var(--accent);
  font-size: 11.5px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.06em;
}
.step__head h3 {
  flex: none;
  margin: 0;
  font-family: var(--font-body);
  font-size: 14.5px;
  font-weight: 650;
  line-height: 1.2;
  letter-spacing: -0.01em;
}
.step__value {
  min-width: 0;
  margin-left: auto;
  overflow: hidden;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.3;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.step__note {
  margin: 10px 0 0;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.5;
  text-wrap: pretty;
}

/* 01 — warna */
.colors { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.color-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 7px 8px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: transparent;
  color: var(--ink);
  font-size: 12px;
  font-weight: 550;
  line-height: 1.1;
  text-align: left;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
}
.color-chip:hover { border-color: rgba(26, 24, 21, 0.45); }
.color-chip__dot {
  flex: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--c);
  box-shadow: inset 0 0 0 1px rgba(26, 24, 21, 0.22);
}
.color-chip__name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.color-chip[aria-pressed="true"] { border-color: var(--ink); background: var(--ink); color: var(--paper); }
.color-chip[aria-pressed="true"] .color-chip__dot {
  box-shadow: inset 0 0 0 1px rgba(26, 24, 21, 0.25), 0 0 0 2px var(--ink), 0 0 0 3px rgba(246, 243, 237, 0.55);
}

/* 02 — desain */
.designs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
.design-tile {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
  padding: 7px;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: transparent;
  text-align: left;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  transition: border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
}
.design-tile:hover { border-color: rgba(26, 24, 21, 0.45); }
.design-tile__thumb {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 64px;
  padding: 6px;
  overflow: hidden;
  border-radius: 2px;
  background: #f5f2ec;
}
.design-tile__thumb img {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}
.design-tile__name {
  color: var(--ink-soft);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.005em;
  overflow-wrap: anywhere;
}
.design-tile[aria-pressed="true"] { border-color: var(--ink); background: #f5f2ec; box-shadow: inset 0 0 0 1px var(--ink); }
.design-tile[aria-pressed="true"] .design-tile__name { color: var(--ink); }

.upload { display: flex; align-items: stretch; gap: 8px; margin-top: 9px; }
.upload__pick {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  padding: 8px 10px 8px 9px;
  border: 1px dashed rgba(26, 24, 21, 0.36);
  border-radius: 4px;
  background: transparent;
  text-align: left;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  transition: border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
}
.upload__pick:hover { border-color: var(--ink); background: rgba(245, 242, 236, 0.65); }
.upload__thumb {
  flex: none;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  overflow: hidden;
  border-radius: 3px;
  background: #e6e1d7;
  color: var(--ink-soft);
}
.upload__thumb svg { display: block; }
.upload__thumb img { display: block; width: 100%; height: 100%; background: #f5f2ec; object-fit: contain; }
.upload__thumb.is-dark { background: #2a2825; }
.upload__thumb.is-dark img { background: transparent; }
.upload__text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.upload__title {
  overflow: hidden;
  color: var(--ink);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.upload__sub { overflow: hidden; color: var(--muted); font-size: 11.5px; line-height: 1.3; text-overflow: ellipsis; white-space: nowrap; }
.upload__pick.is-filled { border-style: solid; }
.upload__pick.is-filled[aria-pressed="true"] { border-color: var(--ink); background: #f5f2ec; box-shadow: inset 0 0 0 1px var(--ink); }
.upload__change,
.upload__clear {
  flex: none;
  min-width: 42px;
  padding: 0 11px;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: transparent;
  color: var(--ink-soft);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  transition: border-color 0.18s ease, color 0.18s ease;
}
.upload__change:hover, .upload__clear:hover { border-color: var(--ink); color: var(--ink); }
.upload__clear { min-width: 38px; padding: 0; color: var(--muted); font-size: 18px; font-weight: 500; line-height: 1; }

/* 03 — penempatan */
.controls { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 16px; }
.control { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
.control__label {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 550;
}
.control__label output { color: var(--muted); font-size: 12px; font-variant-numeric: tabular-nums; font-weight: 500; }
.control--ink { margin-top: 14px; }
.range {
  width: 100%;
  height: 24px;
  margin: 0;
  background: transparent;
  cursor: pointer;
  accent-color: var(--ink);
  -webkit-appearance: none;
  appearance: none;
  touch-action: pan-y;
}
.range::-webkit-slider-runnable-track { height: 3px; border-radius: 999px; background: rgba(26, 24, 21, 0.2); }
.range::-webkit-slider-thumb {
  width: 18px;
  height: 18px;
  margin-top: -7.5px;
  border: 2px solid var(--paper);
  border-radius: 50%;
  background: var(--ink);
  box-shadow: 0 0 0 1px rgba(26, 24, 21, 0.35);
  -webkit-appearance: none;
  appearance: none;
}
.range:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; border-radius: 999px; }
.controls__foot { display: flex; margin-top: 10px; }

/* 04 — efek tinta */
.segmented {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 4px;
}
.segmented__btn {
  padding: 9px 4px;
  border: 0;
  border-right: 1px solid var(--line);
  border-radius: 0;
  background: transparent;
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.1;
  white-space: nowrap;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  transition: background 0.18s ease, color 0.18s ease;
}
.segmented__btn:last-child { border-right: 0; }
.segmented__btn:hover { background: rgba(26, 24, 21, 0.05); }
.segmented__btn[aria-pressed="true"] { background: var(--ink); color: var(--paper); }

/* Tombol */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 17px;
  border: 1px solid transparent;
  border-radius: 3px;
  background: transparent;
  font-family: var(--font-body);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.005em;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}
.btn svg { flex: none; transition: transform 0.25s var(--ease-out); }
.btn--primary { background: var(--ink); color: var(--paper); }
.btn--primary:hover { background: var(--accent); }
.btn--ghost { border-color: var(--line); color: var(--ink); }
.btn--ghost:hover { border-color: var(--ink); color: var(--ink); }
.btn--small {
  gap: 6px;
  padding: 5px 0;
  color: var(--ink-soft);
  font-size: 12.5px;
  font-weight: 550;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
  text-decoration-color: rgba(26, 24, 21, 0.3);
}
.btn--small:hover { color: var(--accent); text-decoration-color: currentColor; }
.btn:disabled { opacity: 0.42; cursor: not-allowed; pointer-events: none; }
.btn:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }

.studio__actions { display: flex; flex-wrap: wrap; gap: 10px; padding-top: 18px; }
.studio__actions .btn--primary { flex: 1 1 210px; }
.studio__actions .btn--ghost { flex: 1 1 100%; }
.studio__status {
  min-height: 1.5em;
  margin: 12px 0 0;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.45;
  text-wrap: pretty;
}
.studio__status.is-ok { color: var(--ink-soft); }
.studio__status.is-error { color: var(--accent); font-weight: 550; }

.color-chip:focus-visible,
.design-tile:focus-visible,
.upload__pick:focus-visible,
.upload__change:focus-visible,
.upload__clear:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}

@media (min-width: 900px) {
  .studio { padding: 26px 32px 44px; }
  .studio__head {
    display: grid;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
    align-items: end;
    gap: 40px;
    margin-bottom: 28px;
    padding-top: 20px;
  }
  .studio__intro { margin: 0 0 0.2em; font-size: 15px; line-height: 1.6; }
  .studio__grid { grid-template-columns: minmax(0, 1.04fr) minmax(0, 0.96fr); gap: 40px; }
  .studio__preview { position: sticky; top: 18px; max-width: none; margin: 0; }
  .colors { grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 8px; }
  .color-chip { padding: 7px 9px; font-size: 12.5px; }
  .designs { gap: 9px; }
  .design-tile { padding: 8px; }
  .design-tile__thumb { height: 76px; padding: 8px; }
  .design-tile__name { font-size: 12px; }
  .upload__pick { padding: 8px 12px 8px 9px; }
  .upload__thumb { width: 42px; height: 42px; }
  .controls { gap: 14px 20px; }
  .step { padding: 18px 0 20px; }
  .studio__actions .btn--ghost { flex: 0 0 auto; }
}

@media (max-width: 380px) {
  .colors { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.001ms !important;
    transition-duration: 0.001ms !important;
  }
}

/* Mode semat (WebView / iframe aplikasi): header halaman disembunyikan karena
   judul sudah ditampilkan oleh header aplikasi. */
html.is-embed .studio { padding-top: 14px; }
html.is-embed .studio__head { display: none; }
html.is-embed .studio__grid { gap: 18px; }
`;
