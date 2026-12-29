# Sablon App — Design Your Own Shirt

Aplikasi mobile **Expo / React Native** untuk memesan kaos sablon: pilih satu dari 8 warna kaos polos, buat desain di **Studio Sablon**, lalu pesan. Saat pesanan dikirim, data pesanan langsung diteruskan ke **WhatsApp Admin**. Aplikasi memiliki autentikasi **Supabase**, kontrol akses berbasis peran (**RBAC Admin vs Pelanggan**), dan notifikasi (lokal & remote).

## Fitur Utama

- Katalog 8 warna kaos polos dengan video putar 360° (hover di web, ketuk di ponsel).
- Studio Sablon: desain preset/kustom (PNG/JPG/WebP/SVG maks. 10 MB), posisi, skala, rotasi, kepekatan tinta, mode tinta otomatis (Screen/Multiply), ekspor PNG 800×800, pratinjau JPEG 800×800.
- Pemesanan + kirim data pesanan ke WhatsApp Admin (`wa.me`) otomatis saat pesan.
- Pesanan Saya (hanya milik pelanggan sendiri) & detail pesanan.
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
