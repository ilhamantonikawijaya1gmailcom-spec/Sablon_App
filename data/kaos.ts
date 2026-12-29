import { ImageSourcePropType } from 'react-native';
import { LegacyShirtColor, ShirtColor } from '../types/shirt';

// Katalog 8 warna kaos polos — nama, hex, gambar diam, dan video 360° berasal
// dari katalog-kaos (assets/data/colors.json + render 3D 800 × 800).
export type KaosColor = {
  slug: ShirtColor;
  name: string;
  nameEn: string;
  hex: string;
  swatch: string; // warna titik pada indeks/chip
  image: ImageSourcePropType;
  video: number;
};

export const KAOS_COLORS: KaosColor[] = [
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  { slug: 'putih', name: 'Putih', nameEn: 'White', hex: '#F6F5F2', swatch: '#F3F1EA', image: require('../assets/kaos/img/putih.jpg'), video: require('../assets/kaos/video/putih.mp4') },
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  { slug: 'hitam', name: 'Hitam', nameEn: 'Black', hex: '#1A1B1E', swatch: '#1E1F22', image: require('../assets/kaos/img/hitam.jpg'), video: require('../assets/kaos/video/hitam.mp4') },
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  { slug: 'navy-blue', name: 'Navy Blue', nameEn: 'Navy', hex: '#1C2C50', swatch: '#1F3057', image: require('../assets/kaos/img/navy-blue.jpg'), video: require('../assets/kaos/video/navy-blue.mp4') },
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  { slug: 'bright-red', name: 'Merah Cerah', nameEn: 'Bright Red', hex: '#D82B2E', swatch: '#D93434', image: require('../assets/kaos/img/bright-red.jpg'), video: require('../assets/kaos/video/bright-red.mp4') },
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  { slug: 'pastel-blue', name: 'Biru Pastel', nameEn: 'Pastel Blue', hex: '#A8C6E2', swatch: '#A9C8E5', image: require('../assets/kaos/img/pastel-blue.jpg'), video: require('../assets/kaos/video/pastel-blue.mp4') },
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  { slug: 'forest-green', name: 'Hijau Forest', nameEn: 'Forest Green', hex: '#1F4A36', swatch: '#24533D', image: require('../assets/kaos/img/forest-green.jpg'), video: require('../assets/kaos/video/forest-green.mp4') },
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  { slug: 'yellow', name: 'Kuning', nameEn: 'Yellow', hex: '#F2C230', swatch: '#F0C234', image: require('../assets/kaos/img/yellow.jpg'), video: require('../assets/kaos/video/yellow.mp4') },
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  { slug: 'light-grey', name: 'Abu Terang', nameEn: 'Light Grey', hex: '#C9CAC7', swatch: '#CACBC8', image: require('../assets/kaos/img/light-grey.jpg'), video: require('../assets/kaos/video/light-grey.mp4') },
];

export const getKaosColor = (slug: string | null | undefined): KaosColor | undefined =>
  KAOS_COLORS.find((c) => c.slug === slug);

export const isShirtColor = (value: string | null | undefined): value is ShirtColor =>
  KAOS_COLORS.some((c) => c.slug === value);

const LEGACY_COLOR_LABEL: Record<LegacyShirtColor, string> = { black: 'Hitam', white: 'Putih' };

// Nama warna untuk ditampilkan, termasuk pesanan lama berwarna 'black' / 'white'.
export const shirtColorLabel = (slug: string): string =>
  getKaosColor(slug)?.name ?? LEGACY_COLOR_LABEL[slug as LegacyShirtColor] ?? slug;
