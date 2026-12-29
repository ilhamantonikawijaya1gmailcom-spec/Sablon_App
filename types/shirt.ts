export type Size = 'S' | 'M' | 'L' | 'XL' | 'OVERSIZE';
export type ShirtType = 'regular' | 'oversize';

// Delapan warna katalog kaos polos (port dari katalog-kaos/assets/data/colors.json).
export type ShirtColor =
  | 'putih'
  | 'hitam'
  | 'navy-blue'
  | 'bright-red'
  | 'pastel-blue'
  | 'forest-green'
  | 'yellow'
  | 'light-grey';

// Warna pada pesanan lama (sebelum katalog 8 warna) agar riwayat pesanan tetap terbaca.
export type LegacyShirtColor = 'black' | 'white';
export type OrderShirtColor = ShirtColor | LegacyShirtColor;

export type DesignSize = { w: number; h: number };

// Template placeholder untuk pesanan lama (sebelum katalog 8 warna + Studio Sablon).
// Hanya dipakai sebagai cadangan saat menampilkan mockup pesanan lama.
export type LegacyShirtTemplate = {
  id: string;
  name: string;
  type: ShirtType;
  color: LegacyShirtColor;
  image: number | null;
  availableSizes: Size[];
  printArea: { x: number; y: number; width: number; height: number };
};

export const SHIRT_TYPE_LABEL: Record<ShirtType, string> = { regular: 'Regular', oversize: 'Oversize' };

// Ukuran yang tersedia per potongan. Regular: S–XL, Oversize: M–OVERSIZE.
export const SIZES_BY_TYPE: Record<ShirtType, Size[]> = {
  regular: ['S', 'M', 'L', 'XL'],
  oversize: ['M', 'L', 'XL', 'OVERSIZE'],
};
