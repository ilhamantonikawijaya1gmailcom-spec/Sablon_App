import { Platform } from 'react-native';

export const API_BASE_URL = 'https://api.flickr.com/services/feeds/photos_public.gne';  // Sumber referensi desain (Flickr public feed).
const TIMEOUT_MS = 10000;

// Fungsi async buatan sendiri: membungkus fetch() dengan Promise constructor (pola getUser() di Modul 3).
// resolve() dipanggil saat sukses, reject() dipanggil saat gagal.
export function getJson<T>(url: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    // fetch() tidak punya batas waktu bawaan, jadi kita batalkan sendiri jika server terlalu lama.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (response.ok) {
          resolve(response.json() as Promise<T>);   
        } else {
          reject(new Error(`Server membalas dengan status ${response.status}.`));
        }
      })
      .catch((error: unknown) => {
        const timedOut = error instanceof Error && error.name === 'AbortError';
        reject(new Error(timedOut
          ? 'Server terlalu lama merespons.'
          : 'Tidak dapat terhubung ke server. Periksa koneksi internet.'));
      })
      .finally(() => clearTimeout(timer));
  });
}

let jsonpSeq = 0;

// JSONP khusus web: feed Flickr tidak mengirim header CORS, sehingga fetch() diblokir browser.
// Dengan <script> + parameter jsoncallback, data tetap bisa dimuat tanpa proxy.
export function getJsonp<T>(url: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      reject(new Error('JSONP hanya tersedia di web.'));
      return;
    }
    const cbName = `__sablonJsonp${Date.now()}_${jsonpSeq++}`;
    const win = window as unknown as Record<string, unknown>;
    const script = document.createElement('script');
    let done = false;

    const cleanup = () => {
      clearTimeout(timer);
      delete win[cbName];
      script.remove();
    };
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      cleanup();
      reject(new Error('Server terlalu lama merespons.'));
    }, TIMEOUT_MS);

    win[cbName] = (data: T) => {
      if (done) return;
      done = true;
      cleanup();
      resolve(data);
    };
    script.onerror = () => {
      if (done) return;
      done = true;
      cleanup();
      reject(new Error('Tidak dapat terhubung ke server. Periksa koneksi internet.'));
    };
    const sep = url.includes('?') ? '&' : '?';
    script.src = `${url}${sep}jsoncallback=${cbName}`;
    script.async = true;
    document.head.appendChild(script);
  });
}
