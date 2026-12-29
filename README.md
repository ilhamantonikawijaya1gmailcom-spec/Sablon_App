# Rill Sablon

Aplikasi mobile Expo (React Native + expo-router) untuk memesan kaos sablon: pilih model, warna, dan ukuran kaos, upload desain (sisi depan saja, belakang saja, atau keduanya), atur mockup, tentukan titik lokasi pengiriman di peta, lalu kirim pesanan. Dilengkapi referensi desain dari Flickr, riwayat pesanan cloud (Supabase), notifikasi lokal/push dan pengingat pengambilan, autentikasi Supabase, serta panel admin dengan kontrol akses berbasis peran (RBAC).

## Pemetaan Materi (Modul 1–6)

| Modul | Implementasi di proyek |
|---|---|
| 1 – Basic Syntax & UI | Custom function (`findTemplate`, `getDesignRect`, `clampPosition`, `getUserRole`, `gmapsUrl`, dll.), loops (`map`/`filter`), Type & Array of Object (`types/`, `data/shirtTemplates.ts`), inline & external styles (`utils/theme.ts`, `StyleSheet.create`). |
| 2 – State, Hooks, Navigation | `useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`, `useContext`; `router.push()`, `router.back()`, `router.replace()`, `router.dismissTo()`, `<Link>`, `useLocalSearchParams`; `app/_layout.tsx` dengan `<Stack.Screen>`. |
| 3 – Async & API Call | `services/productService.ts` mengambil feed eksternal Flickr lalu memetakannya ke object `ShirtProduct` (interface/type di `types/product.ts`); async function custom (`getShirts`, `getShirtById`) dan bawaan (`fetch`); `services/api.ts` memakai Promise constructor dengan `resolve()`/`reject()` serta `.then()`/`.catch()`/`.finally()`. Di web memakai JSONP karena feed tidak mengirim header CORS. |
| 4 – Local & Cloud Storage | **Pesanan** disimpan di tabel Supabase `orders` dengan Row Level Security (RLS): pelanggan hanya bisa membaca/menulis pesanannya sendiri, admin (role `admin`) bisa membaca & mengubah status semua pesanan lintas perangkat (`services/orderStorage.ts`, `supabase/setup_orders.sql`). **Gambar desain** diunggah ke Supabase Storage bucket `designs`. Favorit, pengingat, dan token push perangkat tetap di AsyncStorage (`favoriteService.ts`, `notificationStorage.ts`); sesi login di SecureStore (`lib/supabase.ts`). |
| 5 – Device Access | `expo-document-picker` untuk memilih file desain (`components/DesignUploader.tsx`, semua format `image/*`) dan `expo-haptics` untuk umpan balik getar (`app/order-confirmation.tsx`). Dokumentasi alur logika 5 halaman: `DOKUMENTASI_MODUL5.pdf` (sumber: `DOKUMENTASI_MODUL5.md`). |
| 6 – Push Notifications | `expo-notifications` (`lib/notificationService.ts`): notifikasi lokal (pesanan baru, perubahan status, pengingat harian pengambilan), registrasi token push Expo + sinkron ke akun Supabase, dan pengiriman push jarak jauh via Expo Push Service (`services/orderNotifications.ts`). |
| Autentikasi & Role | Login/daftar dengan Supabase Auth (`app/(auth)/login.tsx`, `context/AuthContext.tsx`); redirect otomatis sebelum login (`app/_layout.tsx`); RBAC: role `admin` vs `customer` (`lib/roles.ts`) membatasi menu & halaman Admin (`app/admin.tsx`, `app/akun.tsx`). |
| Peta Lokasi (pengembangan) | `react-native-maps` (`MapView`) di `components/LocationPicker.native.tsx` (pilih titik pengiriman: tap peta / geser marker) dan `components/LocationPreview.native.tsx` (tampil di Detail Pesanan). Koordinat `latitude`/`longitude` disimpan di tabel `orders`. Fallback web `LocationPicker.tsx`/`LocationPreview.tsx` (tanpa `react-native-maps`; embed/ link Google Maps). |

## Menjalankan

```bash
npm install
npx expo start          # Expo Go / development
npx expo start --web    # pratinjau web (peta memakai fallback)
```

Buat file `.env` di root proyek (tidak ikut di-commit):

```env
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<publishable-key-atau-anon-key>
```

> Gunakan **Publishable key** (`sb_publishable_...`) atau **Legacy anon key** — **jangan** pakai Secret key (`sb_secret_...`): ditolak Supabase di browser dan tidak aman ditanam di APK karena bisa melewati RLS.

## Setup Database (Supabase)

Jalankan skrip `supabase/setup_orders.sql` di **Supabase Dashboard → SQL Editor → New query → Run**. Skrip membuat:

- Tabel `public.orders` (termasuk kolom `latitude`/`longitude`) + sequence nomor pesanan (`#SB-0001`, ...).
- RLS: `select` milik sendiri **atau** admin, `insert` milik sendiri, `update` hanya admin. Admin dikenali dari `is_admin()` = `auth.jwt() -> app_metadata/user_metadata ->> 'role' = 'admin'`.
- Storage bucket publik `designs` (gambar desain, bisa dilihat HP admin) + policy insert untuk user login.

Untuk database yang dibuat sebelum fitur peta (v1.2.0), jalankan tambahan `supabase/add_order_location.sql`:

```sql
alter table public.orders
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;
```

Pesanan pelanggan di HP mana pun akan muncul di layar **Admin** (HP admin) karena keduanya membaca tabel yang sama.

## Peta / Google Maps API key

- Di **Expo Go** dan **iOS** (Apple Maps) peta langsung tampil tanpa API key.
- Di **APK Android standalone** (`react-native-maps` memakai Google Maps), isi `expo.android.config.googleMaps.apiKey` di `app.json` dengan API key dari Google Cloud Console:
  1. Aktifkan **Maps SDK for Android** pada project Google Cloud.
  2. Buat API key → batasi (*Android apps*) ke package `com.ilhamantonika.sablonapp` + SHA-1 keystore EAS (`npx eas-cli@latest credentials -p android`).
  3. Tempel key ke `app.json` → build ulang APK. Tanpa key, area peta di APK Android tampil kosong.
- Di **web** `react-native-maps` tidak didukung → memakai fallback (`LocationPicker.tsx` = info + link, `LocationPreview.tsx` = embed Google Maps).

## Akun & Role (RBAC)

- **Pelanggan (default)** – daftar lewat aplikasi; `user_metadata.role` otomatis diisi `customer`. Hanya melihat menu Pelanggan; halaman `/admin` menampilkan "Akses ditolak".
- **Admin** – buka Supabase Dashboard → Authentication → Users → pilih user → Edit user → **App Metadata** (atau User Metadata): `{ "role": "admin" }`. Setelah login ulang, menu **Admin** muncul di layar Akun dan status pesanan bisa diubah (Diterima → Design Dicek → Proses Sablon → Selesai). `app_metadata.role` diprioritaskan bila keduanya diisi.

## Build APK (EAS)

`eas.json` sudah menyediakan profil `preview` yang menghasilkan APK standalone.

**Penting:** file `.env` tidak ikut ter-upload ke EAS (masuk `.gitignore`), jadi environment variable harus didaftarkan di EAS untuk tiap environment (`preview`, `production`, `development`):

```bash
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_URL --value https://<project-ref>.supabase.co --environment preview --visibility plaintext
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value <publishable-key> --environment preview --visibility plaintext
```

```bash
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
# atau: npm run build:apk
```

Tanpa env tersebut, APK akan menampilkan layar "Konfigurasi belum lengkap" (bukan crash) karena `lib/supabase.ts` memakai placeholder saat env kosong.

- `android.package`: `com.ilhamantonika.sablonapp`; EAS `projectId` dan `owner` ada di `app.json`.
- Nama aplikasi di perangkat: **Rill Sablon**; ikon peluncur kustom (adaptif + monokrom), splash, dan favicon ada di `assets/`; aset brand lengkap (logo horizontal gelap/terang, SVG) ada di `assets/brand/`.
- Push notification jarak jauh (FCM) membutuhkan build preview/development ini — Expo Go tidak mendukung push jarak jauh sejak SDK 53. Notifikasi lokal tetap berfungsi di Expo Go.

## Pemeriksaan

```bash
npx tsc --noEmit    # typecheck
npm run lint        # eslint (expo lint)
```

## Struktur Folder

```
app/            Rute expo-router (layar & layout)
components/     Komponen UI (Screen, MockupViewer, DesignUploader, SideToggle, LocationPicker, dll.)
context/        AuthContext (Supabase) & DraftContext (draft desain per sisi)
data/           Warna & template kaos, topik bantuan
lib/            Supabase client, notificationService, roles (RBAC)
services/       API produk (Flickr), pesanan cloud Supabase (orderStorage), favorit/pengingat lokal, notifikasi
supabase/       Skrip SQL setup tabel orders, RLS, Storage bucket designs, dan kolom lokasi (add_order_location.sql)
types/          Tipe & interface (Order, ShirtTemplate, ShirtProduct, ApiResponse)
utils/          Tema (warna, font, spacing), perhitungan mockup, util peta (maps.ts)
assets/         Ikon aplikasi, render kaos (depan/belakang), video & poster showcase
DOKUMENTASI_MODUL5.pdf   Dokumen alur logika Modul 5 (5 halaman)
```

## Kredit Aset

- Video showcase warna kaos dibuat dari model 3D **"T-shirt" by Tabbuso** di Sketchfab: https://sketchfab.com/3d-models/tshirt-5a21282b2e454d1696547148f617d3d0 — dilisensikan di bawah **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/).
- Render kaos depan/belakang untuk aplikasi ini dibuat dari mesh tersebut.
- Referensi desain diambil dari Flickr public feed (tag: `tshirtgraphic`, `tshirtart`, `tshirtdesign`).
