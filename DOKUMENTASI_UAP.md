# Dokumentasi UAP — Sablon App (Design Your Own Shirt)

Dokumen ini menjelaskan alur logika kode aplikasi **Sablon App** (Expo SDK 58 + React Native + TypeScript + Supabase) sebagai pemenuhan UAP Pemrograman Mobile Modul 1–6, Autentikasi & RBAC, serta Build Aplikasi. Versi PDF: `DOKUMENTASI_UAP.pdf` (8 halaman).

## Ringkasan Aplikasi

Sablon App adalah aplikasi pemesanan kaos sablon: pelanggan memilih satu dari 8 warna kaos polos, membuat desain di Studio Sablon (posisi, skala, rotasi, kepekatan tinta, mode tinta otomatis, unggah gambar kustom), mengekspor pratinjau PNG/JPG 800×800, lalu memesan. Saat pesanan dikirim, data pesanan langsung diteruskan ke WhatsApp Admin. Admin mengelola seluruh pesanan lewat Dashboard Admin.

| Kebutuhan UAP | Status | Lokasi Kode |
|---|---|---|
| Modul 1 — Custom function, loop, array of object, inline & external style | Terpenuhi | `data/kaos.ts`, `app/shirt-selection.tsx`, `utils/theme.ts`, `types/*.ts` |
| Modul 2 — useState/useEffect, push/back/replace/setParams/Link, `_layout.tsx` + `<Stack.Screen>` | Terpenuhi | `app/_layout.tsx`, `app/orders/index.tsx`, `app/order-success.tsx` |
| Modul 3 — fetch API eksternal ke interface, async custom & prebuilt, `.then()/.resolve()/.reject()` | Terpenuhi | `services/api.ts`, `services/productService.ts`, `app/inspirasi/*` |
| Modul 4 ? Penyimpanan persisten (Supabase PostgreSQL + Storage + AsyncStorage) | Terpenuhi | `services/orderStorage.ts`, `supabase/schema.sql`, `services/favoriteService.ts`, `lib/supabase.ts` |
| Modul 5 — Device access (document-picker + pustaka lain) + PDF 5–10 halaman | Terpenuhi | `utils/studioFiles.ts`, `components/KaosSpinMedia.tsx`, `DOKUMENTASI_UAP.pdf` |
| Modul 6 — Push notification lokal & remote | Terpenuhi | `lib/notificationService.ts`, `services/orderNotifications.ts`, `app/notifications.tsx` |
| D — Sebelum login, sesudah login, RBAC Admin vs Pelanggan | Terpenuhi | `context/AuthContext.tsx`, `app/(auth)/login.tsx`, `app/_layout.tsx`, `app/admin.tsx` |
| E — EAS Build preview APK, nama aplikasi, ikon kustom | Terpenuhi | `eas.json`, `app.json`, `assets/icon.png`, `assets/android-icon-*.png` |

**Akun demo**

- Admin: `admin@sablon.app` / `admin123` (peran admin disimpan di `app_metadata.role = 'admin'` pada Supabase).
- Pelanggan: daftar mandiri lewat tab Pelanggan (selalu dibuat dengan peran `customer`).

**Konfigurasi `.env`** (salin dari `.env.example`; tidak di-commit):

```
EXPO_PUBLIC_SUPABASE_URL=https://<proyek>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
EXPO_PUBLIC_ADMIN_WA_NUMBER=6285172159377
```

## 1. Arsitektur & Alur Logika

- **Framework**: Expo SDK 58, expo-router (file-based routing), React 19.3, React Native 0.88, TypeScript strict, Supabase Auth.
- **Struktur folder**: `app/` (layar & route), `components/` (komponen UI), `context/` (AuthContext, DraftContext), `data/` (katalog 8 warna, inspirasi, bantuan), `kaos/` (mesin Studio Sablon HTML/JS), `lib/` (Supabase, notificationService), `services/` (API, penyimpanan, notifikasi), `types/` (tipe data), `utils/` (tema, WhatsApp, file studio).

**Alur utama**

1. Aplikasi dibuka → `AuthContext` memanggil `supabase.auth.getSession()` (sesi dibaca dari SecureStore/localStorage).
2. Belum ada sesi → `_layout.tsx` mengalihkan semua route ke `/(auth)/login`.
3. Login sukses → peran dibaca dari `app_metadata.role` → Admin diarahkan ke `/admin`, Pelanggan ke beranda.
4. Pelanggan: Beranda → `/shirt-selection` (8 warna) → `/mockup-editor` (Studio Sablon) → `/order-confirmation` → `createOrder()` → buka WhatsApp Admin → `/order-success` → `/orders` (hanya pesanan sendiri).
5. Admin: Beranda → `/admin` → ubah status pesanan, hubungi pelanggan via WhatsApp, lihat detail semua pesanan.

```tsx
// app/_layout.tsx — penjaga route (ringkas)
if (!user) { if (!inAuthGroup) router.replace('/(auth)/login'); return; }
if (inAuthGroup) { router.replace('/'); return; }
if (isAdmin) {
  const isCustomerOnly = CUSTOMER_ONLY_ROUTES.includes(top) || (top === 'orders' && segments.length === 1);
  if (isCustomerOnly) router.replace('/admin');
  return;
}
if (ADMIN_ONLY_ROUTES.includes(top)) router.replace('/');
```

## 2. Modul 1 — Basic Syntax & UI

- **Custom function & loops**: `KAOS_COLORS.map(...)` merender 8 kartu kaos di `app/shirt-selection.tsx`; `TYPES.map` dan `sizes.map` untuk model & ukuran; fungsi buatan sendiri `shirtColorLabel()`, `normalizeWaPhone()`, `buildOrderWhatsAppMessage()`, `fmtDate()`, `resolveUserRole()`.
- **Type & array of object**: `type KaosColor`, `const KAOS_COLORS: KaosColor[]`, `type Order`, `type DraftDesign`, `type ShirtProduct`.
- **Inline & external styles**: `StyleSheet.create` di `utils/theme.ts` (external) dipakai sebagai `s.h1`, `s.card`, `s.input`; inline style misalnya `style={[s.txt, { fontWeight: '800' }]}` dan `style={{ backgroundColor: isAdmin ? C.accent : ... }}`.

## 3. Modul 2 — State, Hooks & Navigasi

- **useState & useEffect**: pencarian pesanan di `app/orders/index.tsx` memakai `useState` untuk `query` dan `debounced`, lalu `useEffect` dengan `setTimeout` 300 ms + cleanup `clearTimeout` (debounce).
- **useMemo**: menyaring daftar pesanan hanya saat `orders`, status, atau kata kunci berubah.
- **Navigasi expo-router**: `router.push()` (ke detail/katalog), `router.back()` (detail pesanan), `router.replace()` (login/sukses), `router.setParams()` (filter status di URL), `<Link href="/orders" asChild>`, `useLocalSearchParams()` untuk `id`/`status`.
- **Layout & Stack.Screen**: `app/_layout.tsx` mendaftarkan `(auth)`, `index`, `shirt-selection`, `mockup-editor`, `order-confirmation`, `order-success`, `orders/index`, `orders/[id]`, `admin`, `notifications`, `inspirasi/*`, dan modal `(info)/bantuan`.

## 4. Modul 3 — Asynchronous Programming & API Call

`services/api.ts` mengambil data dari endpoint eksternal (`https://dummyjson.com`) dan membungkus `fetch` dalam Promise buatan sendiri:

```ts
export function getJson<T>(url: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (response.ok) resolve(response.json() as Promise<T>);
        else reject(new Error(`Server membalas dengan status ${response.status}.`));
      })
      .catch((error: unknown) => reject(new Error(timedOut ? 'Server terlalu lama...' : 'Tidak dapat terhubung...')));
  });
}
```

- **Interface/Type**: `types/api.ts` (`ApiResponse<T>`) dan `types/product.ts` (`ApiProduct`, `ShirtProduct`) — data mentah API dipetakan ke objek aplikasi oleh `toShirtProduct()`.
- **Async custom & prebuilt**: `getShirts()` (custom, `async/await` + retry sekali) dan `getJson()` (custom Promise) memakai `fetch` (prebuilt async).
- **Pemakaian di UI**: `app/inspirasi/index.tsx` dan `app/inspirasi/[id].tsx` memanggil `getShirts()`/`getShirtById()` di dalam `useEffect`, menyimpan hasil ke state, dan menampilkan `Loading`/`ErrorMessage`.

## 5. Modul 4 — Penyimpanan Persisten

- **Supabase PostgreSQL (cloud, lintas perangkat)**: `services/orderStorage.ts` menyimpan dan membaca pesanan di tabel `public.orders` (skema lengkap di `supabase/schema.sql`). Nomor order (`#SB-0001` dst) dibuat oleh sequence database, gambar pratinjau diunggah ke Storage bucket publik `order-designs`. RLS: pelanggan hanya bisa insert/lihat pesanannya sendiri (`user_id = auth.uid()`), admin (`app_metadata.role = 'admin'`) bisa melihat semua pesanan dan mengubah status.
- **AsyncStorage (lokal)**: `services/favoriteService.ts` menyimpan favorit di `sablon_favorite_shirts_v1`; `services/notificationStorage.ts` menyimpan token push dan pengingat. Data tetap ada setelah aplikasi ditutup dan dibuka kembali.
- **Realtime lintas HP**: `subscribeToUserOrders` / `subscribeToAllOrders` berlangganan Supabase Realtime (`postgres_changes`). Saat admin mengubah status, HP pelanggan langsung menerima notifikasi lokal (mis. "Pesanan Disetujui Admin"); saat pelanggan membuat pesanan, Dashboard Admin langsung diperbarui dan menampilkan notifikasi "Pesanan Baru Masuk".
- **Supabase Auth (cloud)**: `lib/supabase.ts` membuat client dengan adapter `expo-secure-store` (native) / `localStorage` (web). Sesi login dipulihkan otomatis oleh `AuthContext` saat aplikasi dibuka.
- **Kepemilikan data**: setiap pesanan menyimpan `user_id` dan `user_email`; pelanggan hanya memuat pesanan dengan `user_id` miliknya (`getOrdersForUser`), ditegakkan oleh RLS di database.

## 6. Modul 5 — Device Access

- **expo-document-picker**: memilih gambar desain kustom (PNG/JPG/WebP/SVG, maksimal 10 MB) di Studio Sablon; di native berkas dibaca via `expo-file-system/legacy`.
- **Pustaka perangkat lain**: `expo-video` (video putar 360° kaos), `expo-haptics` (getaran saat kirim pesanan), `expo-file-system` + `expo-sharing` (menyimpan pratinjau 800×800 dan membagikan PNG), `expo-clipboard` (salin token/ID), `expo-device` (deteksi perangkat fisik untuk push token), `expo-notifications`.
- **Peta OpenStreetMap (`react-native-webview` + Leaflet)**: `components/PetaOsm.tsx` (native) / `PetaOsm.web.tsx` (iframe web) merender peta gratis tanpa API key. Ketuk peta / geser marker mengirim koordinat lewat `window.ReactNativeWebView.postMessage`; aplikasi memindahkan pin lewat `injectJavaScript`. `expo-location` dipakai tombol "Pakai Lokasi Saya" (izin lokasi foreground). Koordinat `latitude`/`longitude` disimpan di `public.orders` dan ditampilkan sebagai tautan Google Maps untuk Admin.
- **Dokumen PDF**: dokumen ini (`DOKUMENTASI_UAP.pdf`, 8 halaman) mendokumentasikan alur logika kode dan disimpan di repositori GitHub.

## 7. Modul 6 — Push Notifications

- `lib/notificationService.ts` mengatur `Notifications.setNotificationHandler` (banner/suara saat aplikasi terbuka), kanal Android `orders`/`default`, izin notifikasi, dan pendaftaran push token (`getExpoPushTokenAsync` dengan `projectId` dari `app.json`).
- **Lokal**: `notifyNewOrder()` saat pesanan dibuat dan `notifyOrderStatusChanged()` saat admin mengubah status; `scheduleDailyReminder()` untuk pengingat harian pengambilan pesanan pukul 09.00.
- **Remote**: `sendRemotePushAsync(token, content)` mengirim ke Expo Push API; token tersimpan di AsyncStorage.
- **Routing**: ketukan notifikasi diarahkan ke `/orders/[id]` atau halaman pengaturan lewat `routeToNotificationScreen()` di `app/_layout.tsx`.

## 8. Autentikasi, Sebelum/Sesudah Login & RBAC

**Sebelum login**: semua route selain `(auth)` dialihkan ke `/login`. Halaman login memiliki tab **Pelanggan** (masuk/daftar) dan **Admin** (masuk dengan akun admin, tanpa pendaftaran mandiri).

**Sesudah login**: beranda menampilkan nama, email, dan badge peran (`ADMIN` / `PELANGGAN`). Pelanggan melihat menu pemesanan; Admin melihat tombol **Buka Dashboard Admin** dan tidak dapat membuat pesanan.

**Sumber peran**: `resolveUserRole()` hanya membaca `app_metadata.role === 'admin'` (tidak bisa diubah pengguna sendiri). `user_metadata.role` sengaja diabaikan untuk mencegah eskalasi hak akses. Pendaftaran mandiri selalu `role: 'customer'`.

| Fitur / Route | Admin | Pelanggan |
|---|---|---|
| `/login`, `/bantuan`, `/inspirasi`, `/notifications` | Ya | Ya |
| `/admin` (Dashboard Admin) | Ya | Tidak (dialihkan) |
| `/shirt-selection`, `/mockup-editor`, `/order-confirmation`, `/order-success` | Tidak (dialihkan ke `/admin`) | Ya |
| `/orders` (Pesanan Saya) | Tidak (dialihkan) | Ya, hanya milik sendiri |
| `/orders/[id]` | Semua pesanan | Hanya pesanan sendiri |
| Ubah status & hubungi pelanggan via WhatsApp | Ya | Tidak |

**Lapisan penjagaan**: (1) route guard di `app/_layout.tsx`; (2) guard di layar `app/admin.tsx` dan `app/orders/[id].tsx`; (3) filter data `getOrdersForUser`; (4) penyembunyian menu di beranda dan halaman inspirasi.

## 9. Integrasi WhatsApp — Data Pesanan Langsung Terkirim

Saat pelanggan menekan **Kirim Pesanan** di `app/order-confirmation.tsx`:

1. `createOrder()` mengunggah pratinjau 800?800 ke Supabase Storage lalu menyimpan pesanan ke tabel `public.orders` (termasuk `user_id`, `user_email`, URL gambar, metadata desain & tinta). Admin di perangkat lain langsung melihatnya lewat Realtime.
2. `sendOrderToAdminWhatsApp(order)` membangun pesan berisi Order ID, tanggal, nama, nomor WhatsApp, alamat, catatan, model/warna/ukuran/jumlah kaos, nama desain, mode tinta, kepekatan, dan status.
3. Nomor tujuan dinormalisasi (`08…` → `628…`) lalu membuka `https://wa.me/<EXPO_PUBLIC_ADMIN_WA_NUMBER>?text=<pesan>`.
   - Native (Android/iOS): `Linking.openURL(url)` membuka aplikasi WhatsApp dengan pesan siap kirim.
   - Web: `window.open(url, '_blank')`; bila popup diblokir, halaman sukses menampilkan tombol kirim ulang.
4. Halaman `/order-success` dan detail pesanan menyediakan tombol **Kirim ke WhatsApp Admin** untuk mengirim ulang. Admin dapat menekan **WhatsApp Pelanggan** untuk menghubungi pelanggan.

## 10. Build Aplikasi (EAS), Nama & Ikon

- **Nama tampilan**: `app.json` → `"name": "Sablon App"`.
- **Ikon kustom**: `"icon": "./assets/icon.png"` (1024×1024) dan `android.adaptiveIcon` (`foregroundImage`, `backgroundImage`, `monochromeImage`, `backgroundColor`).
- **Android package**: `com.ilhamantonika.sablonapp`.
- **Profil EAS**: `eas.json` memiliki profil `development`, `preview` (`buildType: "apk"`, `distribution: "internal"`), dan `production` (`app-bundle`).
- **Perintah build**: `eas build -p android --profile preview` → menghasilkan tautan unduhan APK standalone.

## 11. Checklist Demo

1. Buka aplikasi tanpa sesi → diarahkan ke halaman login (kondisi sebelum login).
2. Login sebagai pelanggan → beranda pelanggan, pilih kaos, buat desain di Studio Sablon, ekspor PNG 800×800, isi form, kirim pesanan → WhatsApp Admin terbuka dengan data pesanan lengkap.
3. Buka **Pesanan Saya** → hanya pesanan milik pelanggan tersebut yang tampil.
4. Keluar, login sebagai Admin (`admin@sablon.app` / `admin123`) → Dashboard Admin menampilkan semua pesanan, ubah status, kirim notifikasi status, dan hubungi pelanggan via WhatsApp.
5. Tunjukkan upaya pelanggan membuka `/admin` → dialihkan dan tidak bisa melihat data admin.
6. Tunjukkan notifikasi lokal/pengingat di menu Notifikasi, serta APK hasil EAS build.
