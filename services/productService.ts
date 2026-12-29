import { Platform } from 'react-native';
import { ApiResponse } from '../types/api';
import { FlickrFeed, FlickrFeedItem, ShirtProduct } from '../types/product';
import { delay } from '../utils/delay';
import { getJson, getJsonp } from './api';

// Referensi desain kaos sablon diambil dari Flickr public feed (tanpa API key).
// Beberapa tag digabung agar hasilnya khusus desain kaos cetak/sablon, bukan foto produk biasa.
const FEEDS = ['tshirtgraphic', 'tshirtart', 'tshirtdesign'];
const FEED_BASE = 'https://api.flickr.com/services/feeds/photos_public.gne';
const MAX_ITEMS = 24;
const MAX_ATTEMPTS = 2;
const RETRY_DELAY_MS = 800;

const RELEVANT_TITLE = /t-?shirt|tee\b|shirt|desain|design|graphic|print|sablon|artwork/i;
const BLOCKED_TITLE = /weeding|vinyl|decal|sticker|machine|heat press/i;

const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Terjadi kesalahan tidak dikenal.');

// Di web, feed diambil lewat JSONP (getJsonp) karena Flickr tidak mengirim header CORS.
// Di Android/iOS, fetch biasa (getJson) dipakai dengan nojsoncallback=1.
const fetchFeed = (tag: string): Promise<FlickrFeed> => {
  if (Platform.OS === 'web') {
    return getJsonp<FlickrFeed>(`${FEED_BASE}?tags=${tag}&tagmode=all&format=json`);
  }
  return getJson<FlickrFeed>(`${FEED_BASE}?tags=${tag}&tagmode=all&format=json&nojsoncallback=1`);
};

// author dari feed berbentuk: nobody@flickr.com ("nama_kreator")
const parseAuthor = (raw: string) => {
  const match = raw.match(/"([^"]+)"/);
  return match ? match[1] : 'Flickr';
};

// Mengubah data mentah API (FlickrFeedItem) menjadi objek yang dipakai aplikasi (ShirtProduct).
const toShirtProduct = (item: FlickrFeedItem): ShirtProduct | null => {
  const title = (item.title ?? '').replace(/\s+/g, ' ').trim();
  if (!title || !RELEVANT_TITLE.test(title) || BLOCKED_TITLE.test(title)) return null;
  const thumbUrl = item.media?.m;
  if (!thumbUrl) return null;
  const id = Number((item.link ?? '').replace(/\/$/, '').split('/').pop());
  if (!Number.isInteger(id) || id <= 0) return null;

  const author = parseAuthor(item.author ?? '');
  const base = thumbUrl.replace(/_m\.jpg$/, '');
  return {
    id,
    title,
    brand: author,
    description: `Referensi desain kaos sablon dari ${author} di Flickr. Gunakan sebagai inspirasi, lalu buat desain versimu sendiri di Sablon.`,
    thumbnail: `${base}_z.jpg`,
    image: `${base}_b.jpg`,
    sourceUrl: item.link,
    tags: (item.tags ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 8),
  };
};

// Cache hasil terakhir supaya halaman detail tidak perlu memanggil feed berulang kali.
let cache: ShirtProduct[] = [];

// Versi async/await + try/catch. Jika gagal, dicoba ulang sekali setelah jeda (delay).
// Hasilnya selalu berbentuk ApiResponse, jadi pemanggil cukup memeriksa `success`.
export async function getShirts(): Promise<ApiResponse<ShirtProduct[]>> {
  let lastError = 'Gagal memuat referensi desain.';
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      // Ambil semua feed tag sekaligus; feed yang gagal dianggap kosong agar tag lain tetap tampil.
      const feeds = await Promise.all(
        FEEDS.map(async (tag) => {
          try {
            const raw = await fetchFeed(tag);
            return raw.items ?? [];
          } catch {
            return [] as FlickrFeedItem[];
          }
        }),
      );

      const seen = new Set<number>();
      const data: ShirtProduct[] = [];
      for (const item of feeds.flat()) {
        const ref = toShirtProduct(item);
        if (ref && !seen.has(ref.id)) {
          seen.add(ref.id);
          data.push(ref);
        }
      }
      if (data.length === 0) throw new Error('Tidak ada referensi desain yang tersedia saat ini.');
      const limited = data.slice(0, MAX_ITEMS);
      cache = limited;
      return { success: true, data: limited, message: `${limited.length} referensi desain berhasil dimuat.` };
    } catch (e) {
      lastError = errorMessage(e);
      if (attempt < MAX_ATTEMPTS) await delay(RETRY_DELAY_MS);
    }
  }
  return { success: false, data: [], message: lastError };
}

// Versi .then() + Promise.reject(). Jika gagal, Promise-nya ditolak (rejected),
// dan pemanggil menangkapnya dengan .catch().
export function getShirtById(id: number): Promise<ApiResponse<ShirtProduct>> {
  if (!Number.isInteger(id) || id <= 0) {
    return Promise.reject(new Error('ID referensi tidak valid.'));
  }
  const cached = cache.find((x) => x.id === id);
  if (cached) {
    return Promise.resolve({ success: true, data: cached, message: 'Detail referensi berhasil dimuat.' });
  }
  return getShirts().then((res) => {
    if (!res.success) throw new Error(res.message);
    const found = res.data.find((x) => x.id === id);
    if (!found) throw new Error('Referensi desain tidak ditemukan.');
    return { success: true, data: found, message: 'Detail referensi berhasil dimuat.' };
  });
}
