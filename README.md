# Sablon App — Design Your Own Shirt

Aplikasi mobile **Expo / React Native** untuk memesan kaos sablon: pilih satu dari 8 warna kaos polos, buat desain di **Studio Sablon**, lalu pesan. Saat pesanan dikirim, data pesanan langsung diteruskan ke **WhatsApp Admin**. Aplikasi memiliki autentikasi **Supabase**, kontrol akses berbasis peran (**RBAC Admin vs Pelanggan**), dan notifikasi (lokal & remote).

## Fitur Utama

- Katalog 8 warna kaos polos dengan video putar 360° (hover di web, ketuk di ponsel).
- Studio Sablon: desain preset/kustom (PNG/JPG/WebP/SVG maks. 10 MB), posisi, skala, rotasi, kepekatan tinta, mode tinta otomatis (Screen/Multiply), ekspor PNG 800×800, pratinjau JPEG 800×800.
- Input alamat dilengkapi **peta OpenStreetMap** (Leaflet di `react-native-webview`, gratis tanpa API key): pelanggan mengetuk peta / menggeser pin atau memakai GPS (`expo-location`) untuk menandai titik pengiriman. Koordinat tersimpan di database dan tampil sebagai tautan Google Maps di Dashboard Admin, detail pesanan, dan pesan WhatsApp Admin.
- Pemesanan tersimpan di **database Supabase** (`public.orders` + Storage `order-designs`) sehingga bisa diakses lintas perangkat, lalu data pesanan dikirim ke WhatsApp Admin (`wa.me`).
- Realtime lintas HP: pesanan baru langsung muncul di Dashboard Admin (+ notifikasi "Pesanan Baru Masuk"); perubahan status oleh Admin langsung memperbarui HP pelanggan (+ notifikasi lokal).
- Pesanan Saya (hanya milik pelanggan sendiri, dibatasi RLS) & detail pesanan.
- Dashboard Admin: semua pesanan, ringkasan status, ubah status, WhatsApp pelanggan.
- Inspirasi kaos dari API eksternal + favorit (AsyncStorage).
- Notifikasi lokal, pengingat harian, dan push token Expo.

## Akun Demo

| Peran | Email | Password | Keterangan |
|---|---|---|---|
| Admin | `admin@sablon.app` | `admin123` | Peran dari `app_metadata.role = "admin"` di Supabase |
| Pelanggan | daftar sendiri | — | Tab Pelanggan → Daftar di sini (role `customer`) |

## Konfigurasi

Salin `.env.example` menjadi `.env` lalu isi:

```env
EXPO_PUBLIC_SUPABASE_URL=https://<proyek>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
EXPO_PUBLIC_ADMIN_WA_NUMBER=6285172159377
```

`EXPO_PUBLIC_ADMIN_WA_NUMBER` adalah nomor WhatsApp Admin/toko tujuan kiriman data pesanan (format internasional tanpa `+`/spasi).

Database: jalankan `supabase/schema.sql` di SQL Editor Supabase (atau lewat MCP) untuk membuat tabel `public.orders`, sequence nomor order, RLS, publikasi Realtime, dan bucket Storage `order-designs`. Pastikan akun admin memiliki `app_metadata.role = "admin"` (diatur lewat Dashboard Supabase / service role).

## Menjalankan

```bash
npm install
npx expo start
```

Web: tekan `w` pada Expo CLI. Android: `npx expo start --android` (butuh development build untuk modul native tertentu).

## Build Android (EAS)

```bash
eas build -p android --profile preview
```

Profil `preview` di `eas.json` menghasilkan APK standalone (`distribution: internal`, `buildType: apk`). Nama aplikasi `Sablon App`, ikon kustom, dan `android.package` diatur di `app.json`.

## Dokumentasi

- `DOKUMENTASI_UAP.pdf` (8 halaman) & `DOKUMENTASI_UAP.md` — alur logika kode Modul 1–6, autentikasi & RBAC, integrasi WhatsApp, build.
- `DOKUMENTASI_MODUL2.md`, `DOKUMENTASI_MODUL3.md`, `DOKUMENTASI_MODUL5.md`, `DOKUMENTASI_MODUL5.pdf`, `DOKUMENTASI_MODUL6.md` — dokumentasi per modul.
