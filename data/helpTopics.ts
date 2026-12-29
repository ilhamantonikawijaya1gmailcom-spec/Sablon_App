import { STATUS_FLOW, STATUS_LABEL } from '../types/order';
import { SHIRT_TYPE_LABEL, ShirtType, SIZES_BY_TYPE } from '../types/shirt';
import { KAOS_COLORS } from './kaos';

// Isi halaman Bantuan. Dipakai oleh app/(info)/bantuan/index.tsx dan [...slug].tsx.
export type HelpLink = { label: string; href: string };
export type HelpPage = { title: string; body: string[]; links?: HelpLink[] };

export const helpTopics: HelpLink[] = [
  { label: 'Cara Memesan', href: '/bantuan/cara-pesan' },
  { label: 'Panduan Ukuran', href: '/bantuan/ukuran' },
  { label: 'Arti Status Pesanan', href: '/bantuan/status' },
];

const isModel = (v?: string): v is ShirtType => v === 'regular' || v === 'oversize';

// Ukuran diambil dari data yang sama dengan pemilih ukuran di Katalog Kaos.
const sizesOf = (type: ShirtType) => SIZES_BY_TYPE[type];

// slug = array path setelah /bantuan, misal ['ukuran', 'regular'] untuk /bantuan/ukuran/regular.
export function resolveHelp(slug: string[]): HelpPage | null {
  const [topic, sub, ...rest] = slug;
  if (rest.length > 0) return null;

  if (topic === 'cara-pesan' && !sub) {
    return {
      title: 'Cara Memesan',
      body: [
        '1. Tekan "Mulai Design", lalu pilih satu dari 8 warna kaos di Katalog Kaos. Ketuk gambar kaos untuk memutar tampak 360°.',
        '2. Pilih potongan (Regular atau Oversize) dan ukuran, lalu tekan "Lanjut ke Studio Sablon".',
        '3. Di Studio Sablon, pilih desain contoh atau impor gambar sendiri (PNG, JPG, WebP, atau SVG).',
        '4. Atur ukuran, rotasi, posisi, dan efek tinta, lalu tekan "Lanjut Konfirmasi".',
        '5. Isi data pemesan, lalu kirim pesanan. Pantau perkembangannya di menu "Pesanan Saya".',
      ],
    };
  }

  if (topic === 'status' && !sub) {
    return {
      title: 'Arti Status Pesanan',
      body: STATUS_FLOW.map((st, i) => `${i + 1}. ${STATUS_LABEL[st]}`),
    };
  }

  if (topic === 'ukuran') {
    if (!sub) {
      return {
        title: 'Panduan Ukuran',
        body: ['Pilih potongan kaos untuk melihat ukuran yang tersedia.'],
        links: (Object.keys(SHIRT_TYPE_LABEL) as ShirtType[]).map((t) => ({
          label: `Kaos ${SHIRT_TYPE_LABEL[t]}`,
          href: `/bantuan/ukuran/${t}`,
        })),
      };
    }
    if (isModel(sub)) {
      return {
        title: `Ukuran Kaos ${SHIRT_TYPE_LABEL[sub]}`,
        body: [
          `Ukuran tersedia: ${sizesOf(sub).join(', ')}.`,
          `Warna tersedia: ${KAOS_COLORS.map((c) => c.name).join(', ')}.`,
        ],
        links: [{ label: 'Lihat Panduan Ukuran', href: '/bantuan/ukuran' }],
      };
    }
  }
  return null;
}
