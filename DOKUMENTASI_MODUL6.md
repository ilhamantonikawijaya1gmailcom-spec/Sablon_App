# Dokumentasi Demo — Modul 6 (Push Notification) pada Rill Sablon

Dokumen ini ditulis dari kode yang **benar-benar ada** di project. Nomor baris bisa bergeser sedikit jika kode diubah.
Rubrik penilaian Modul 6 (bagian Tugas Pekan Demo = 70%):

| Kriteria | Bobot | Di mana di aplikasi |
|---|---|---|
| Codelab 1–3 | 30% | Dikerjakan di lab sesuai PDF (tidak termasuk dokumen ini) |
| Pemberitahuan Lokal & Terjadwal | 5% | Notifikasi lokal instan: konfirmasi pesanan baru (`order-confirmation`) + fallback status pesanan; terjadwal: pengingat pengambilan harian 09.00 (`services/orderNotifications.ts`) |
| Pendaftaran Token Push | 5% | Menu **Notifikasi** → **Aktifkan Notifikasi** (`app/notifications.tsx` → `registerForPushNotificationsAsync()`), token disimpan di perangkat + akun (Supabase `user_metadata.expo_push_token`) |
| Pengujian Pemberitahuan Push Jarak Jauh | 10% | Token push dipakai nyata oleh Admin untuk mengirim update status via Expo Push Service (`sendRemotePushAsync`), fallback lokal; tombol **Salin Token** tetap ada untuk uji manual di `expo.dev/notifications` |
| Penerima Pemberitahuan & Perutean Dalam Aplikasi | 15% | `app/_layout.tsx` (received listener, response listener, cold start, payload tertunda saat belum login) + `routeToNotificationScreen()` + `app/orders/[id].tsx` (pesanan tidak ditemukan) |
| Jawab Pertanyaan | 15% | Bagian 8 di bawah |
| Menyelesaikan Tantangan (kode langsung) | 20% | Bagian 9 di bawah |

---

## 1. Fitur nyata yang memakai notifikasi

1. **Infrastruktur notifikasi (`lib/notificationService.ts`)** — pembungkus `expo-notifications`: handler foreground, kanal Android `default` & `orders`, cek/minta izin, pendaftaran token push, notifikasi lokal instan, pengingat harian, pembatalan per `notificationId`, remote push via Expo Push Service, perutean payload, dan store notifikasi diterima.
2. **Konfirmasi pesanan baru (lokal instan)** — saat pelanggan menekan *Kirim Pesanan* (`app/order-confirmation.tsx`), setelah pesanan tersimpan aplikasi mengirim notifikasi lokal "Pesanan Berhasil Dibuat" berisi data `{ screen: '/orders/[id]', orderId }`. Hanya dikirim bila izin notifikasi sudah aktif (tidak memaksa prompt di tengah checkout).
3. **Update status pesanan (remote push / lokal instan)** — di halaman **Admin**, setiap tombol *Ubah Status → ...* memanggil `notifyOrderStatusChanged()`. Jika perangkat sudah mendaftarkan token push, notifikasi dikirim sebagai **push jarak jauh** lewat `POST https://exp.host/--/api/v2/push/send` (di aplikasi nyata peran ini dipegang backend). Jika token belum ada atau pengiriman gagal, otomatis jatuh ke **notifikasi lokal instan**. Judul/isi menyesuaikan status:
   - `design_checked` → "Desain Sudah Dicek"
   - `printing` → "Pesanan Sedang Dicetak"
   - `completed` → "Pesanan Selesai — Siap Diambil" (sekaligus menjadwalkan pengingat, lihat poin 4).
4. **Pengingat pengambilan terjadwal (lokal, `DAILY`)** — saat status pesanan menjadi `completed`, `ensurePickupReminder()` menjadwalkan notifikasi harian pukul **09.00** "Pengingat Pengambilan" (`"Pesanan #SB-xxxx sudah siap diambil di outlet Rill Sablon."`) dengan data `{ screen: '/orders/[id]', orderId }`. `notificationId` disimpan per pesanan di AsyncStorage (`services/notificationStorage.ts`). Pengingat bisa dibatalkan:
   - dari **Detail Pesanan** (halaman **Pengingat Pengambilan** muncul hanya saat status `completed`): *Batalkan Pengingat* bila sudah diambil, atau *Aktifkan Pengingat Pengambilan* bila ingin mengaktifkan lagi;
   - dari menu **Notifikasi** bagian **Pengingat Pengambilan Aktif**.
5. **Menu Notifikasi → "Pengaturan Notifikasi" (`/notifications`)** — bukan lagi ajang tombol uji acak. Isinya:
   - status izin notifikasi + tombol **Aktifkan Notifikasi / Perbarui Token Push** (minta izin → ambil `ExponentPushToken[...]` → simpan di perangkat + `supabase.auth.updateUser({ data: { expo_push_token } })`);
   - token perangkat (bisa disalin untuk uji manual push jarak jauh di `expo.dev/notifications`);
   - daftar **Pengingat Pengambilan Aktif** + tombol *Batalkan*;
   - **Notifikasi Terakhir Diterima** (informasi notifikasi terakhir yang masuk saat aplikasi terbuka).
6. **Perutean notifikasi (foreground, background, cold start)** — payload `{ screen, orderId }` mengarahkan pengguna ke layar yang tepat; `orderId` → **Detail Pesanan**, `screen` dari whitelist → layar tersebut, selain itu → **Beranda**. Jika `orderId` tidak ditemukan di perangkat, Detail Pesanan menampilkan state **"Pesanan tidak ditemukan"** + tombol ke **Pesanan Saya** (bukan layar kosong).

**Integrasi dengan modul sebelumnya:** tombol **Notifikasi** ada di Beranda (`app/index.tsx`); notifikasi status dikirim dari alur Admin yang sudah ada; `order-confirmation.tsx` tetap menjalankan haptics + `createOrder` seperti Modul 5, hanya ditambah satu baris `notifyNewOrder(order.id)`. Data pesanan disimpan di Supabase (tabel `orders`, RLS); token akun memakai Supabase auth metadata.

---

## 2. Struktur file

**File baru:**
| File | Isi |
|---|---|
| `lib/notificationService.ts` | Pembungkus `expo-notifications`: handler, kanal, izin, token push, lokal instan, remote push, harian, batal, routing payload, store notifikasi diterima |
| `services/orderNotifications.ts` | Logika domain: `notifyNewOrder`, `notifyOrderStatusChanged`, `ensurePickupReminder`, `cancelPickupReminder`, `listPickupReminders`, konstanta jam pengingat |
| `services/notificationStorage.ts` | AsyncStorage untuk token push perangkat + daftar pengingat per pesanan (`notificationId`) |
| `app/notifications.tsx` | Layar **Pengaturan Notifikasi** (`/notifications`) |
| `DOKUMENTASI_MODUL6.md` | Dokumen ini |

**Diubah:**
| File | Perubahan |
|---|---|
| `app/_layout.tsx` | Listener notifikasi diterima + respons ketukan, cold start, payload tertunda saat belum login, judul screen `notifications` → "Pengaturan Notifikasi" |
| `app/admin.tsx` | `advance()` memanggil `notifyOrderStatusChanged(o.id, next)` setelah `updateOrderStatus` |
| `app/order-confirmation.tsx` | Setelah `createOrder`, memanggil `notifyNewOrder(order.id)` (lokal instan, fire-and-forget) |
| `app/orders/[id].tsx` | State loading & "Pesanan tidak ditemukan"; kartu **Pengingat Pengambilan** untuk pesanan `completed` (aktifkan/batalkan) |
| `app/index.tsx` | Tombol **Notifikasi** → `/notifications` |
| `package.json` / `package-lock.json` | + `expo-notifications`, `expo-device`, `expo-clipboard` |
| `app.json` | Plugin `expo-notifications` (`color: "#FF4D3D"`, `defaultChannel: "default"`); `extra.eas.projectId` + `owner` dari project Expo `@ilhamantonika/sablon-app` |

---

## 3. Penjelasan konsep (bahasa sederhana)

- **Notifikasi Lokal** = dipicu perangkat sendiri, bisa 100% offline. Di app ini: konfirmasi pesanan baru, fallback update status, dan pengingat pengambilan harian.
- **Notifikasi Push Jarak Jauh** = dikirim lewat server push (Expo Push Service → APNs/FCM) memakai **ExponentPushToken** perangkat. Di app ini: update status pesanan dari Admin dikirim sebagai remote push bila token sudah terdaftar. Karena pesanan di app ini tersimpan lokal (tanpa backend), halaman Admin yang berperan sebagai pengirim; token juga disimpan di `user_metadata.expo_push_token` Supabase sebagai representasi pendaftaran sisi akun.
- **Kenapa remote push dulu, lalu fallback lokal?** Token = alamat perangkat untuk push. Kalau token ada, admin mengirim lewat Expo Push Service; kalau token belum ada / Expo menolak / jaringan gagal, aplikasi mengirim notifikasi lokal instan agar pelanggan tetap dapat kabar. Status pesanan sudah tersimpan sebelum notifikasi dikirim, jadi kegagalan notifikasi tidak membatalkan perubahan status.
- **Pengingat pengambilan (`DAILY`)** = analog "misi selesai, alarm dibatalkan" dari Codelab 2: pesanan selesai → alarm pengingat harian dibuat dan `notificationId`-nya disimpan; saat pelanggan sudah mengambil pesanan → `cancelScheduledNotificationAsync(notificationId)` membatalkan alarm tertentu itu saja.
- **Token Push & projectId** = `getExpoPushTokenAsync({ projectId })` butuh projectId Expo dan perangkat fisik (`Device.isDevice`); emulator ditolak. `app.json` sudah terhubung ke project Expo `@ilhamantonika/sablon-app` (projectId `bf34b7f5-2a20-4d23-b90f-58baf844bca5`) lewat `extra.eas.projectId`. Di Android Expo Go (SDK ≥ 53) push remote tidak tersedia (butuh development build + FCM); di iOS Expo Go bisa selama projectId tersedia.
- **Kanal Notifikasi Android** = `default` dan `orders`, keduanya `AndroidImportance.MAX`. Notifikasi instan di Android memakai trigger `{ channelId: 'orders' }` agar heads-up (trigger `null` jatuh ke channel fallback); di iOS `null`.
- **Handler foreground (`setNotificationHandler`)** = dipasang di level modul agar banner/suara tetap tampil saat app terbuka; memakai `shouldShowBanner` + `shouldShowList` (pengganti `shouldShowAlert` yang deprecated).
- **Tiga status siklus hidup saat diketuk**:
  - **Foreground** → handler menampilkan banner; `addNotificationReceivedListener` mem-publish notifikasi ke store (tampil di menu Notifikasi).
  - **Background** → tap memicu `addNotificationResponseReceivedListener` → `routeToNotificationScreen`.
  - **Cold start** (app mati) → tap memuat ulang app; respons dibaca lewat `getLastNotificationResponse()` setelah sesi login siap.
- **Payload routing**: `{ "screen": "/orders/[id]", "orderId": "#SB-0001", "type": "order_status" }`. Urutan: `orderId` → `/orders/[id]`; `screen` harus ada di whitelist (`/`, `/orders`, `/notifications`, `/admin`, `/inspirasi`, `/bantuan`); selain itu → `router.replace('/')`. `type` hanya penanda konteks (`new_order`, `order_status`, `pickup_reminder`).

---

## 4. Lokasi implementasi tiap materi

| Materi Modul 6 | File : baris | Keterangan |
|---|---|---|
| Handler foreground | `lib/notificationService.ts`:15–22 | `setNotificationHandler` level modul |
| Kanal Android | `lib/notificationService.ts`:26–48 | `default` & `orders`, `AndroidImportance.MAX` |
| Cek izin tanpa prompt | `lib/notificationService.ts`:54–61 | `hasNotificationPermission` (dipakai konfirmasi pesanan baru & layar pengaturan) |
| Minta izin | `lib/notificationService.ts`:65–77 | `ensureNotificationPermission` (`getPermissionsAsync` → `requestPermissionsAsync`) |
| Validasi perangkat fisik | `lib/notificationService.ts`:92–94 | `Device.isDevice` |
| Ambil `projectId` | `lib/notificationService.ts`:99 | `Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId` |
| Ambil token Expo | `lib/notificationService.ts`:107 | `getExpoPushTokenAsync({ projectId })` |
| Notifikasi lokal instan | `lib/notificationService.ts`:133–143 | `sendLocalNotification`, trigger `{ channelId }` (Android) / `null` (iOS) |
| Remote push Expo | `lib/notificationService.ts`:153–177 | `sendRemotePushAsync` → `POST exp.host/--/api/v2/push/send`, cek ticket `status === 'ok'` |
| Pengingat harian | `lib/notificationService.ts`:182–192 | `scheduleDailyReminder` (`DAILY`, `hour`, `minute`, `channelId`) |
| Batalkan per ID | `lib/notificationService.ts`:196–198 | `cancelScheduledNotificationAsync(id)` |
| Routing payload | `lib/notificationService.ts`:204–225 | whitelist + `orderId` → `/orders/[id]` + fallback `/` |
| Store notifikasi diterima | `lib/notificationService.ts`:236–261 | `publishReceived`, `getLatestReceived`, `subscribeReceived` |
| Pesan per status | `services/orderNotifications.ts`:20–42 | `PICKUP_REMINDER_HOUR/MINUTE`, `STATUS_MESSAGE` |
| Konfirmasi pesanan baru | `services/orderNotifications.ts`:46–53 | `notifyNewOrder` (lokal instan, cek izin saja) |
| Update status (remote → fallback lokal) | `services/orderNotifications.ts`:59–77 | `notifyOrderStatusChanged`; `completed` → `ensurePickupReminder`; token ada → `sendRemotePushAsync`; gagal → `sendLocalNotification` |
| Jadwalkan pengingat pengambilan | `services/orderNotifications.ts`:82–110 | cek reminder lama → izin → `scheduleDailyReminder` → simpan `notificationId` |
| Batalkan pengingat | `services/orderNotifications.ts`:114–120 | `cancelNotification(id)` + hapus record |
| Storage token & pengingat | `services/notificationStorage.ts`:16–54 | `sablon_push_token_v1`, `sablon_order_reminders_v1` |
| Listener diterima (foreground) | `app/_layout.tsx`:42 | `addNotificationReceivedListener(publishReceived)` |
| Listener respons ketukan | `app/_layout.tsx`:43–53 | `addNotificationResponseReceivedListener`; belum login → `pendingPayload`; clear last response |
| Pembersihan listener | `app/_layout.tsx`:54–57 | `receivedSub.remove()`, `responseSub.remove()` |
| Perutean setelah sesi siap + cold start | `app/_layout.tsx`:64–79 | payload tertunda → route; `getLastNotificationResponse()` + dedupe `handledResponseId` + `clearLastNotificationResponse()` |
| Register screen | `app/_layout.tsx`:112 | `notifications` → "Pengaturan Notifikasi" |
| Tombol Beranda | `app/index.tsx`:61–63 | `<Link href="/notifications" asChild>` |
| Admin mengubah status | `app/admin.tsx`:23–36 | `updateOrderStatus` → `load()` → `notifyOrderStatusChanged` |
| Konfirmasi pesanan baru | `app/order-confirmation.tsx`:37–50 | setelah `createOrder` → `notifyNewOrder(order.id)` (baris 47) |
| Pengaturan: aktifkan izin + token | `app/notifications.tsx`:50–83 | `handleEnable`: izin → token → simpan perangkat → `supabase.auth.updateUser` metadata |
| Pengaturan: salin token | `app/notifications.tsx`:87–97 | `Clipboard.setStringAsync` |
| Pengaturan: batalkan pengingat | `app/notifications.tsx`:101–112 | `cancelPickupReminder` → refresh daftar |
| Pengaturan: UI | `app/notifications.tsx`:114–202 | section 121, 158, 188 |
| Detail: pengingat pengambilan | `app/orders/[id].tsx`:41–63, 96–129 | `enableReminder` / `disableReminder` + kartu untuk status `completed` |
| Detail: state tidak ditemukan/loading | `app/orders/[id].tsx`:65–81 | `ActivityIndicator`; "Pesanan tidak ditemukan" + tombol ke `/orders` |
| Plugin config | `app.json`:28–34 | plugin `expo-notifications` |

---

## 5. Cara kerja alur logika

**A. Pesanan baru (lokal instan) — `order-confirmation.tsx` → `notifyNewOrder`:**
```
tekan "Kirim Pesanan" → submit()
 → createOrder(...) → order tersimpan
 → Haptics.notificationAsync(Success)
 → notifyNewOrder(order.id)                      (fire-and-forget, tidak menahan navigasi)
     → hasNotificationPermission()? belum granted → berhenti (tidak memaksa prompt)
     → sendLocalNotification({ title: 'Pesanan Berhasil Dibuat', body, data: { screen: '/orders/[id]', orderId, type: 'new_order' } })
 → reset() → router.replace('/order-success')
```
Notifikasi instan muncul sebagai banner (handler foreground) dan saat diketuk mengarah ke Detail Pesanan.

**B. Admin ubah status — `admin.tsx` → `notifyOrderStatusChanged`:**
```
tekan "Ubah Status → ..."
 → next = STATUS_FLOW[index + 1]
 → await updateOrderStatus(o.id, next); load()
 → try { await notifyOrderStatusChanged(o.id, next) } catch { /* status tetap tersimpan */ }

notifyOrderStatusChanged(orderId, status):
 → status === 'completed'? → ensurePickupReminder(orderId)   (lihat C)
 → content = STATUS_MESSAGE[status] + data { screen: '/orders/[id]', orderId, type: 'order_status', status }
 → token = getStoredPushToken()
 → token ada?
     → sendRemotePushAsync(token, content)
         → POST https://exp.host/--/api/v2/push/send { to, title, body, data, sound, priority: 'high', channelId: 'orders' }
         → ticket.status === 'ok'? → selesai (notifikasi dikirim lewat cloud)
         → gagal (HTTP/error/jaringan) → lanjut fallback
 → fallback: ensureNotificationPermission() → sendLocalNotification(content)
```

**C. Pengingat pengambilan harian (terjadwal) — `ensurePickupReminder` / `cancelPickupReminder`:**
```
ensurePickupReminder(orderId):
 → getReminder(orderId) masih ada? → return reminder yang sama
 → ensureNotificationPermission() → ditolak? return { ok: false }
 → const id = await scheduleDailyReminder(9, 0, {
     title: 'Pengingat Pengambilan',
     body: `Pesanan ${orderId} sudah siap diambil di outlet Rill Sablon.`,
     data: { screen: '/orders/[id]', orderId, type: 'pickup_reminder' }
   })   // trigger { type: DAILY, hour: 9, minute: 0, channelId: 'orders' }
 → saveReminder({ orderId, notificationId: id, kind: 'pickup', createdAt })  // AsyncStorage

cancelPickupReminder(orderId)  // dari Detail Pesanan atau Pengaturan Notifikasi
 → getReminder(orderId) → cancelScheduledNotificationAsync(notificationId) → removeReminder(orderId)
```
Pengingat harian berjalan di sistem operasi, jadi tetap muncul walau aplikasi ditutup; saat diketuk payload `orderId` membuka Detail Pesanan. Di Detail Pesanan (status `completed`), kartu **Pengingat Pengambilan** menampilkan status aktif/tidak dan tombol untuk membatalkan atau mengaktifkan kembali.

**D. Aktivasi notifikasi & token — `app/notifications.tsx` → `handleEnable`:**
```
tekan "Aktifkan Notifikasi" / "Perbarui Token Push"
 → ensureNotificationPermission(): kanal Android dibuat → getPermissionsAsync → requestPermissionsAsync
     → ditolak? pesan error, berhenti
 → registerForPushNotificationsAsync()
     → web? unsupported; !Device.isDevice? emulator
     → projectId = Constants.expoConfig.extra.eas.projectId ?? Constants.easConfig.projectId
         → kosong? error "projectId belum diatur..."
     → getExpoPushTokenAsync({ projectId }) → ExponentPushToken[...]
 → setStoredPushToken(token)                    // perangkat (AsyncStorage)
 → supabase.auth.updateUser({ data: { expo_push_token: token } })   // akun (user_metadata)
 → tampilkan token + "Terdaftar untuk akun: <email>"
```
Token inilah yang dipakai `notifyOrderStatusChanged` untuk mengirim remote push. Tombol **Salin Token** tetap disediakan untuk uji manual di `https://expo.dev/notifications`.

**E. Perutean payload (`routeToNotificationScreen`):**
```
data = notification.request.content.data
 → orderId ada?  → router.push({ pathname: '/orders/[id]', params: { id: orderId } })
 → screen ada & ada di ALLOWED_SCREENS? → router.push(screen)
 → selain itu → router.replace('/')   // fallback beranda
```
Di `app/orders/[id].tsx`: selama data dimuat tampil spinner; jika `getOrder(id)` null → tampilan "Pesanan tidak ditemukan" + tombol **Lihat Semua Pesanan** (jadi payload dengan `orderId` palsu/tidak ada tidak menghasilkan layar kosong).

**F. Tiga status siklus hidup di `app/_layout.tsx`:**
```
useEffect listener (aktif selama app hidup):
  addNotificationReceivedListener(publishReceived)          // notifikasi tiba di foreground → store → kartu "Terakhir Diterima"
  addNotificationResponseReceivedListener(response => {      // pengguna mengetuk notifikasi
    handledResponseId.current = identifier
    clearLastNotificationResponse()
    if (!userRef.current) { pendingPayload.current = content.data; return }  // belum login → tunda
    routeToNotificationScreen(content.data, router)
  })
  cleanup: kedua subscription .remove()

useEffect setelah sesi siap (!isLoading && user):
  pendingPayload ada? → route lalu kosongkan           // tap saat belum login, dilanjutkan setelah login
  last = getLastNotificationResponse()                 // cold start (app mati lalu dibuka dari notifikasi)
  if (last && identifier belum ditangani):
    handledResponseId.current = identifier
    clearLastNotificationResponse()
    routeToNotificationScreen(content.data, router)
```
Kedua effect dijaga `Platform.OS === 'web'`. Menunggu `!isLoading && user` mencegah bentrok dengan guard auth (`!user → /(auth)/login`); payload yang diketuk saat belum login disimpan dulu lalu dijalankan setelah login supaya tujuan tidak hilang.

---

## 6. Langkah demonstrasi di ponsel

Syarat umum: login, jalankan `npx expo start --go --clear`, scan QR dengan Expo Go (iOS Expo Go bisa untuk semua langkah bila projectId tersedia; Android Expo Go hanya lokal).

### 6.1 Aktivasi (sekali)
1. Beranda → **Notifikasi** → tekan **Aktifkan Notifikasi** → izinkan notifikasi.
2. Karena `projectId` sudah diatur di `app.json`, token `ExponentPushToken[...]` tampil dan tersimpan untuk perangkat + akun (Supabase `user_metadata.expo_push_token`). Jika pengambilan token gagal, pesan error dari Expo tampil dan notifikasi lokal/fallback tetap berfungsi.

### 6.2 Pesanan baru (lokal instan + perutean)
1. **Mulai Design** → pilih baju/ukuran → upload → atur mockup → isi data → **Kirim Pesanan**.
2. Banner "Pesanan Berhasil Dibuat" muncul; di halaman Berhasil tekan **Lihat Detail Pesanan** (atau ketuk banner → langsung ke Detail Pesanan).

### 6.3 Update status dari Admin (remote push / lokal instan + perutean)
1. Beranda → **Admin** → pada kartu pesanan tekan **Ubah Status → Desain Dicek**, lalu **→ Proses Sablon**.
2. Setiap perubahan memunculkan notifikasi "Desain Sudah Dicek"/"Pesanan Sedang Dicetak" (via remote push bila token aktif; jika tidak, lokal instan — pertama kali akan meminta izin).
3. **Foreground**: ketuk banner → **Detail Pesanan** `#SB-xxxx`.
4. **Background**: tekan Home, lalu dari notifikasi yang masuk ketuk → app terbuka di Detail Pesanan.
5. **Cold start**: tutup app dari app switcher sebelum mengetuk notifikasi → app dibuka dari notifikasi → setelah sesi login siap → Detail Pesanan. (Bisa juga pakai notifikasi terjadwal 6.4.)

### 6.4 Pesanan selesai → pengingat pengambilan (terjadwal + batal)
1. Di **Admin**, tekan **Ubah Status → Selesai** pada pesanan.
2. Notifikasi "Pesanan Selesai — Siap Diambil" muncul; sistem otomatis menjadwalkan pengingat harian **09.00** (cek menu **Notifikasi** → **Pengingat Pengambilan Aktif** menampilkan `#SB-xxxx`; atau buka Detail Pesanan → kartu **Pengingat Pengambilan**).
3. Uji pembatalan: di Detail Pesanan tekan **Batalkan Pengingat** → pengingat hilang dari daftar (setara pelanggan sudah mengambil pesanan). Tekan **Aktifkan Pengingat Pengambilan** untuk membuat lagi.
4. Untuk melihat notifikasi terjadwal benar-benar muncul saat demo: ubah sementara `PICKUP_REMINDER_HOUR`/`PICKUP_REMINDER_MINUTE` di `services/orderNotifications.ts`:20–21 ke menit berikutnya (atau ubah `scheduleDailyReminder` ke `TIME_INTERVAL` 10 detik saat tantangan kode langsung), selesaikan pesanan, tunggu, lalu ketuk → Detail Pesanan. Kembalikan ke `9, 0` setelah selesai.

### 6.5 Uji push jarak jauh manual (opsional, bukti token berfungsi)
1. Di menu **Notifikasi**, tekan **Salin Token**.
2. Buka `https://expo.dev/notifications` → tempel token → isi judul/isi → Data JSON `{"screen": "/orders/[id]", "orderId": "#SB-0001"}` → kirim.
3. Ketuk notifikasi → Detail Pesanan. Coba payload `{"screen": "/orders"}` → Pesanan Saya; `{"orderId": "#TIDAK-ADA"}` → tampilan "Pesanan tidak ditemukan"; payload kosong/asing → Beranda.

### 6.6 Prasyarat push jarak jauh
1. **projectId** — sudah beres: project Expo `@ilhamantonika/sablon-app` (`bf34b7f5-2a20-4d23-b90f-58baf844bca5`) sudah ditautkan lewat `eas init` dan tercatat di `app.json` (`extra.eas.projectId`, `owner`). Setelah mengubah `app.json`, jalankan ulang `npx expo start --go --clear`.
2. **Perangkat fisik**: `Device.isDevice` menolak emulator.
3. **Android**: Expo Go Android (SDK ≥ 53) tidak mendukung token/push remote → butuh development build + Firebase/FCM (modul bagian 3.1). Tanpa itu, semua notifikasi tetap jalan lewat fallback lokal.

---

## 7. Hasil pengujian (jujur apa adanya)

| Pengujian | Hasil |
|---|---|
| `npx tsc --noEmit` | Lulus, 0 error |
| `npx expo lint` | File Modul 6 (`lib/notificationService.ts`, `services/orderNotifications.ts`, `services/notificationStorage.ts`, `app/notifications.tsx`, `app/_layout.tsx`, `app/admin.tsx`, `app/order-confirmation.tsx`, `app/orders/[id].tsx`, `app/index.tsx`): 0 error, 0 warning. Masih ada 2 error lama di `app/inspirasi/[id].tsx` dan `app/inspirasi/index.tsx` (tidak terkait Modul 6) |
| Versi paket | `expo-notifications ~58.1.12`, `expo-device ~58.0.5`, `expo-clipboard ~58.0.4` |

**Batasan pengujian yang perlu kamu tahu:**
- Setelah perombakan ini pengujian hanya statis (typecheck + lint); **belum diuji ulang di ponsel** — lakukan langkah bagian 6 di perangkat.
- **Remote push** butuh jaringan; project Expo sudah ditautkan (`projectId` ada di `app.json`). Jika pengiriman gagal, kode otomatis mengirim notifikasi lokal (tidak hilang). Pada build Expo Go Android, token tidak tersedia sehingga selalu memakai lokal.
- **Pengingat harian 09.00** baru akan berbunyi pada jam tersebut; untuk demo cepat lakukan langkah 6.4 poin 4.
- ID pengingat disimpan di AsyncStorage per perangkat; jika data aplikasi dihapus, jadwal di sistem juga ikut terhapus.
- Pengiriman remote push dilakukan dari halaman Admin (bukan backend) karena data pesanan aplikasi ini lokal; di produksi panggilan yang sama dilakukan server memakai token yang tersimpan di akun.

---

## 8. Contoh pertanyaan asisten + jawaban (berdasarkan kode ini)

**1. Apa beda notifikasi lokal dan push jarak jauh di aplikasi ini?**
Lokal dipicu perangkat: konfirmasi pesanan baru, fallback update status, dan pengingat pengambilan harian. Push jarak jauh dikirim lewat Expo Push Service memakai ExponentPushToken: update status pesanan dari Admin. 

**2. Kenapa Admin mengirim remote push dulu lalu fallback ke lokal?**
Karena token adalah alamat perangkat untuk push; bila token terdaftar, notifikasi dikirim lewat cloud (`sendRemotePushAsync`). Bila token belum ada atau Expo menolak/jaringan gagal, `notifyOrderStatusChanged` memakai `sendLocalNotification` supaya pelanggan tetap dapat kabar. Perubahan status sudah tersimpan lebih dulu, jadi kegagalan notifikasi tidak membatalkan pesanan.

**3. Bagaimana token push didapat dan dipakai?**
`registerForPushNotificationsAsync` (`lib/notificationService.ts`:88): cek web → cek `Device.isDevice` → kanal Android → izin → baca `projectId` → `getExpoPushTokenAsync({ projectId })`. Di layar Pengaturan, token disimpan ke AsyncStorage (`sablon_push_token_v1`) dan ke akun lewat `supabase.auth.updateUser({ data: { expo_push_token } })`. Saat Admin mengubah status, token dibaca `getStoredPushToken()` lalu dipakai `sendRemotePushAsync`.

**4. Kapan notifikasi lokal instan benar-benar dikirim?**
Dua tempat: (a) `notifyNewOrder` setelah pesanan berhasil dibuat, tapi hanya jika izin sudah aktif (`hasNotificationPermission`, tidak memaksa prompt); (b) fallback di `notifyOrderStatusChanged` saat remote push tidak terkirim/token tidak ada, dan izin diminta dulu lewat `ensureNotificationPermission`.

**5. Jelaskan fitur pengingat pengambilan dan bagaimana `notificationId` dikelola.**
Saat status menjadi `completed`, `notifyOrderStatusChanged` memanggil `ensurePickupReminder`: menjadwalkan `scheduleDailyReminder(9, 0, ...)` dan menyimpan `{ orderId, notificationId, kind: 'pickup', createdAt }` lewat `saveReminder`. Untuk membatalkan, `cancelPickupReminder` membaca reminder → `cancelScheduledNotificationAsync(notificationId)` → hapus record. Jadi yang dibatalkan hanya notifikasi pesanan itu, bukan semua jadwal.

**6. Kenapa memakai pengingat harian `DAILY` dan bukan `TIME_INTERVAL`?**
Kebutuhan bisnisnya: pelanggan diingatkan tiap pagi pukul 09.00 sampai pesanan diambil. `DAILY` cocok untuk jam tetap berulang; di SDK 58 `DailyTriggerInput` tidak punya properti `repeats`. `TIME_INTERVAL` lebih cocok untuk jeda relatif (mis. uji cepat 10 detik).

**7. Apa fungsi `shouldShowBanner` dan `shouldShowList`?**
`shouldShowBanner` menampilkan banner saat aplikasi di foreground; `shouldShowList` menampilkan di daftar/notification center. Keduanya pengganti `shouldShowAlert` yang deprecated.

**8. Kenapa kanal Android dibuat sebelum izin/token?**
Sejak Android 13 prompt izin notifikasi baru muncul setelah ada minimal satu notification channel. Karena itu `ensureNotificationPermission` memanggil `ensureAndroidChannel` sebelum `requestPermissionsAsync`, dan `getExpoPushTokenAsync` juga dipanggil setelahnya.

**9. Kenapa notifikasi instan Android memakai trigger `{ channelId: 'orders' }`?**
Trigger `null` di Android memakai channel fallback dengan importance bukan MAX, bisa tidak heads-up. `{ channelId: 'orders' }` adalah `ChannelAwareTriggerInput` yang tetap instan tetapi memakai kanal MAX buatan kita. Di iOS dipakai `null`.

**10. Jelaskan perutean payload untuk tiga status siklus hidup.**
- Foreground: banner tampil lewat handler → `addNotificationReceivedListener` → `publishReceived` (tampil di menu Notifikasi).
- Background/lalu diketuk: `addNotificationResponseReceivedListener` → set `handledResponseId`, `clearLastNotificationResponse()`, jika sudah login `routeToNotificationScreen(content.data, router)`; jika belum login simpan ke `pendingPayload`.
- Cold start: effect setelah `!isLoading && user` membaca `pendingPayload` atau `getLastNotificationResponse()`, dedupe dengan `handledResponseId`, clear, lalu route.

**11. Bagaimana aturan `routeToNotificationScreen`?**
`orderId` dicek dulu → `router.push({ pathname: '/orders/[id]', params: { id: orderId } })`. Lalu `screen` dicocokkan ke whitelist `ALLOWED_SCREENS` (`/`, `/orders`, `/notifications`, `/admin`, `/inspirasi`, `/bantuan`) → `router.push(screen)`. Selain itu → `router.replace('/')`.

**12. Kenapa ada whitelist dan penanganan "Pesanan tidak ditemukan"?**
Payload datang dari luar (push/klik); whitelist mencegah navigasi ke route asing/error. Untuk `orderId` yang tidak ada di penyimpanan lokal (mis. payload uji dari expo.dev), detail menampilkan pesan "Pesanan tidak ditemukan" + tombol ke `/orders` alih-alih layar kosong.

**13. Kenapa ada `pendingPayload` dan `handledResponseId`?**
`pendingPayload` menunda perutean jika notifikasi diketuk saat pengguna belum login, lalu menjalankannya setelah sesi siap agar tujuan tidak hilang tertimpa redirect ke halaman login. `handledResponseId` mencegah notifikasi yang sama diproses dua kali (listener + cold start) dan `clearLastNotificationResponse()` mencegah route terulang saat app dibuka lagi.

**14. Kenapa `getLastNotificationResponse()` sinkron, bukan `...Async`?**
Di SDK 58 fungsi sinkron itu yang direkomendasikan; `getLastNotificationResponseAsync`/`clearLastNotificationResponseAsync` hanya membungkus versi sinkron dan sudah deprecated.

**15. Kenapa notifikasi konfirmasi pesanan baru tidak meminta izin?**
Karena `notifyNewOrder` memakai `hasNotificationPermission()` (cek saja). Prompt izin diminta secara sadar di menu **Notifikasi** atau saat fitur pengingat/status membutuhkannya, supaya tidak mengganggu momen checkout. Jika pengguna belum mengaktifkan izin, notifikasi konfirmasi tidak dikirim dan alur pesanan tetap berjalan.

**16. Kenapa `cancelNotification` memakai `cancelScheduledNotificationAsync(id)`, bukan `cancelAllScheduledNotificationsAsync()`?**
Karena pengingat disimpan per pesanan; membatalkan satu pesanan tidak boleh menghapus pengingat pesanan lain.

**17. Apa fungsi `expo-device`, `expo-constants`, `expo-clipboard`, dan async-storage di sini?**
`expo-device`: `Device.isDevice` (perangkat fisik). `expo-constants`: membaca `projectId`. `expo-clipboard`: menyalin token untuk uji manual. AsyncStorage: menyimpan token perangkat dan daftar pengingat (per pesanan `notificationId`).

**18. Kenapa listener harus `.remove()` di cleanup?**
Mencegah kebocoran memori/listener ganda saat komponen di-unmount atau effect dijalankan ulang.

**19. Bagaimana pelanggan membatalkan pengingat setelah mengambil pesanan?**
Dua jalan: Detail Pesanan (status `completed`) → tombol **Batalkan Pengingat**; atau menu **Notifikasi** → **Pengingat Pengambilan Aktif** → **Batalkan**. Keduanya memanggil `cancelPickupReminder(orderId)`.

---

## 9. Contoh modifikasi kode yang mungkin diminta

| Permintaan | Yang diubah |
|---|---|
| Ganti jam pengingat pengambilan jadi 19.30 | `services/orderNotifications.ts`:20–21 `PICKUP_REMINDER_HOUR = 19`, `PICKUP_REMINDER_MINUTE = 30` (tampilan di Detail Pesanan ikut otomatis) |
| Uji cepat pengingat (10 detik) | ganti sementara `scheduleDailyReminder(...)` di `services/orderNotifications.ts`:93 dengan `TIME_INTERVAL` `seconds: 10` |
| Ganti teks notifikasi status | `STATUS_MESSAGE` di `services/orderNotifications.ts`:25–42 |
| Ganti teks konfirmasi pesanan baru | `notifyNewOrder` di `services/orderNotifications.ts`:48–52 |
| Ganti isi pengingat pengambilan | `ensurePickupReminder` di `services/orderNotifications.ts`:93–97 |
| Kirim lokal instan selalu (tanpa remote) untuk status | hapus blok token di `notifyOrderStatusChanged` (`services/orderNotifications.ts`:69–73) |
| Tambah route tujuan payload (mis. `/upload-design`) | tambahkan ke `ALLOWED_SCREENS` di `lib/notificationService.ts`:204 |
| Ubah fallback payload tak dikenal jadi `/orders` | `lib/notificationService.ts`:224 `router.replace('/')` → `router.replace('/orders')` |
| Ubah pengingat jadi sekali besok pagi | ganti `scheduleDailyReminder` di `lib/notificationService.ts`:182–192 menjadi trigger `DATE` dengan `date` besok 09.00 |
| Matikan suara notifikasi foreground | `lib/notificationService.ts`:19 `shouldPlaySound: false` |
| Matikan getaran kanal Android | `lib/notificationService.ts`:42–46 set `enableVibrate: false` / hapus `vibrationPattern` |
| Ganti warna aksen notifikasi Android | `app.json`:31 (`color`) dan `lightColor` di `lib/notificationService.ts`:33, 43 |
| Konfirmasi pesanan baru juga minta izin | ganti `hasNotificationPermission` di `notifyNewOrder` jadi `ensureNotificationPermission` |
| Hapus fitur pengingat pengambilan | hapus panggilan `ensurePickupReminder` di `notifyOrderStatusChanged` (baris 60) dan kartu di `app/orders/[id].tsx`:96–129 |

---

## 10. Hal yang perlu dipelajari sebelum demo

1. Jelaskan alur pesanan baru → notifikasi lokal instan (dan kenapa tidak memaksa prompt izin).
2. Jelaskan alur Admin ubah status → remote push via token → fallback lokal, dan kenapa status tetap tersimpan walau notifikasi gagal.
3. Jelaskan pengingat pengambilan: kapan dijadwalkan, kenapa `DAILY`, di mana `notificationId` disimpan, dan bagaimana membatalkannya (satu ID, bukan semua).
4. Sebutkan 4 langkah `registerForPushNotificationsAsync`, ke mana token disimpan (perangkat + `user_metadata.expo_push_token`), dan ke mana token dipakai (`sendRemotePushAsync`, salin untuk `expo.dev/notifications`).
5. Jelaskan beda `addNotificationReceivedListener`, `addNotificationResponseReceivedListener`, dan `getLastNotificationResponse()`; peran `handledResponseId`, `pendingPayload`, dan `clearLastNotificationResponse()`.
6. Jelaskan aturan `routeToNotificationScreen` + whitelist + fallback + penanganan "Pesanan tidak ditemukan".
7. Jelaskan batasan Expo Go Android vs iOS untuk push remote dan solusinya (development build + FCM / iOS + projectId).
8. Latihan tanpa AI: ubah jam pengingat, ubah teks status salah satu status, tambah satu route ke payload, lalu pastikan `npx tsc --noEmit` tetap bersih.
