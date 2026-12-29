// Tipe pesan antara aplikasi (native/web) dan halaman Studio Sablon yang
// berjalan di WebView (native) atau iframe (web).

export type InkMode = 'auto' | 'multiply' | 'screen' | 'solid';
export type InkBlend = 'multiply' | 'screen' | 'normal';
export type InkRule =
  | 'none'
  | 'manual'
  | 'light'
  | 'light-solid'
  | 'dark-light'
  | 'dark-solid';
export type StatusKind = '' | 'ok' | 'error';
export type ExportPurpose = 'order' | 'download';

export type StudioColorInfo = { slug: string; name: string; hex: string };

export type StudioDesignInfo = {
  id: string;
  kind: 'preset' | 'custom';
  name: string;
  base: number;
  w: number;
  h: number;
};

export type StudioInkInfo = {
  mode: InkMode;
  label: string;
  blend: InkBlend;
  rule: InkRule;
};

// Posisi dalam koordinat kanvas 800 × 800 (x 80–720, y 100–680).
export type StudioState = {
  color: StudioColorInfo;
  design: StudioDesignInfo | null;
  ink: StudioInkInfo;
  x: number;
  y: number;
  scale: number;
  rot: number;
  opacity: number;
  hasDesign: boolean;
  custom: { name: string } | null;
};

// Pesan Studio → Aplikasi.
export type StudioToHost =
  | { type: 'ready'; state: StudioState }
  | { type: 'state'; state: StudioState }
  | { type: 'status'; text: string; kind?: StatusKind }
  | { type: 'pick' }
  | {
      type: 'exported';
      purpose: ExportPurpose;
      ok: boolean;
      dataUrl?: string;
      mime?: string;
      filename?: string;
      state?: StudioState;
      error?: string;
    };

// Perintah Aplikasi → Studio.
export type StudioCommand =
  | { cmd: 'hello' }
  | { cmd: 'status'; text: string; kind?: StatusKind }
  | { cmd: 'set-custom'; name: string; dataUrl: string; width?: number; height?: number }
  | { cmd: 'export'; purpose: ExportPurpose; format?: 'png' | 'jpeg'; quality?: number }
  | { cmd: 'set-color'; color: string }
  | { cmd: 'select-design'; id: string };

export type KaosStudioHandle = { send: (cmd: StudioCommand) => void };

export type KaosStudioProps = {
  initialColor?: string | null;
  onMessage: (message: StudioToHost) => void;
};
