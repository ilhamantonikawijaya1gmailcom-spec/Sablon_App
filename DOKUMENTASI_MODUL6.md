# Dokumentasi Demo — Modul 6 (Push Notification) pada Sablon_App

Dokumen ini ditulis dari kode yang **benar-benar ada** di project. Nomor baris bisa bergeser sedikit jika kode diubah.
Rubrik penilaian Modul 6 (bagian Tugas Pekan Demo = 70%):

| Kriteria | Bobot | Di mana di aplikasi |
|---|---|---|
| Codelab 1–3 | 30% | Dikerjakan di lab sesuai PDF (tidak termasuk dokumen ini) |
| Pemberitahuan Lokal & Terjadwal | 5% | `lib/notificationService.ts` + menu **Notifikasi** (`app/notifications.tsx`) + `app/admin.tsx` |
| Pendaftaran Token Push | 5% | `registerForPushNotificationsAsync()` → tombol **Daftarkan & Ambil Token Push** |
| Pengujian Pemberitahuan Push Jarak Jauh | 10% | Kartu **Uji Push Jarak Jauh** di menu Notifikasi (token + salin token + contoh payload) |
| Penerima Pemberitahuan & Perutean Dalam Aplikasi | 15% | `app/_layout.tsx` (received listener, response listener, cold start) + `routeToNotificationScreen()` |
| Jawab Pertanyaan | 15% | Bagian 8 di bawah |
| Menyelesaikan Tantangan (kode langsung) | 20% | Bagian 9 di bawah |

---

## 1. Fitur baru

1. **Menu Notifikasi (`/notifications`)** — layar demo terpusat yang berisi:
   - **Token Push Perangkat**: tombol *Daftarkan & Ambil Token Push* untuk mengambil `ExponentPushToken[...]`, tombol *Salin Token* (`expo-clipboard`), dan status/pesan error.
   - **Notifikasi Lokal & Terjadwal**: tombol *Kirim Notifikasi Instan*, *Jadwalkan Pengingat 10 Detik*, *Jadwalkan Pengingat Harian 08.00*, dan *Batalkan Pengingat Terjadwal*. Setiap penjadwalan menyimpan `notificationId` yang dikembalikan `scheduleNotificationAsync` dan ditampilkan di layar.
   - **Uji Push Jarak Jauh**: panduan singkat mengirim notifikasi dari `https://expo.dev/notifications` beserta contoh payload Data JSON.
   - **Notifikasi Terakhir Diterima (Foreground)**: menampilkan judul, isi, dan data JSON notifikasi terakhir yang masuk saat aplikasi terbuka.
2. **Notifikasi status pesanan (integrasi alur app)** — di halaman **Admin**, setiap kali tombol *Ubah Status → ...* ditekan, aplikasi mengirim notifikasi lokal instan "Pesanan #SB-xxxx diperbarui" berisi data `{ screen: '/orders/[id]', orderId: '#SB-xxxx' }`. Mengetuk notifikasi itu langsung membuka **Detail Pesanan**.
3. **Perutean notifikasi** — di `app/_layout.tsx` aplikasi mendengarkan:
   - notifikasi yang masuk saat aplikasi di latar depan (`addNotificationReceivedListener`),
   - ketukan notifikasi saat aplikasi hidup di latar belakang/depan (`addNotificationResponseReceivedListener`),
   - ketukan notifikasi saat aplikasi mati / *cold start* (`getLastNotificationResponse()`),
   lalu mengarahkan pengguna sesuai payload `data`.

**Integrasi dengan modul sebelumnya:** menu Notifikasi dibuka dari tombol baru **Notifikasi** di Beranda (`app/index.tsx`), memakai komponen `Btn` dan tema `utils/theme.ts` yang sama. Perutean payload memakai route yang sudah ada (`/orders/[id]`, `/orders`, `/admin`, `/inspirasi`, `/bantuan`, `/cabang`, `/notifications`, `/`). Alur pesanan (Modul 1–3) tidak diubah; `advance()` di `app/admin.tsx` hanya ditambah pengiriman notifikasi setelah status tersimpan.

---

## 2. Struktur file

**File baru:**
| File | Isi |
|---|---|
| `lib/notificationService.ts` | Semua logika `expo-notifications`: handler foreground, kanal Android, izin, token push, notifikasi lokal/terjadwal/batal, routing payload, store notifikasi diterima |
| `app/notifications.tsx` | Layar demo **Notifikasi** (route `/notifications`) |
| `DOKUMENTASI_MODUL6.md` | Dokumen ini |

**Diubah:**
| File | Perubahan |
|---|---|
| `app/_layout.tsx` | Import service; listener notifikasi diterima + listener respons ketukan; penanganan cold start; daftar `<Stack.Screen name="notifications">` |
| `app/index.tsx` | Tombol ghost **Notifikasi** → `/notifications` |
| `app/admin.tsx` | Setelah `updateOrderStatus`, kirim notifikasi lokal dengan payload `{ screen: '/orders/[id]', orderId }` |
| `package.json` | + `expo-notifications`, `expo-device`, `expo-clipboard` (via `npx expo install`) |
| `app.json` | + plugin `expo-notifications` (`color: "#FF4D3D"`, `defaultChannel: "default"`) |

---

## 3. Penjelasan konsep (bahasa sederhana)

- **Notifikasi Lokal** = dijadwalkan oleh perangkat sendiri, bekerja tanpa internet. Contoh: pengingat 10 detik, pengingat harian 08.00, notifikasi status pesanan dari halaman Admin.
- **Notifikasi Push Jarak Jauh** = dikirim server (di sini lewat Expo Push Service / `expo.dev/notifications`) ke perangkat lewat internet. Butuh **ExponentPushToken** milik perangkat.
- **ExponentPushToken** = "alamat" unik perangkat. Diambil dengan `getExpoPushTokenAsync({ projectId })` setelah izin diberikan. Token butuh **projectId** Expo (`expo.extra.eas.projectId` di `app.json`) dan **perangkat fisik** (`Device.isDevice`).
- **Kanal Notifikasi (Android 8.0+)** = pengelompokan notifikasi yang mengatur suara, getar, dan prioritas. Di sini ada dua kanal dengan `AndroidImportance.MAX`: `default` (umum) dan `orders` (status pesanan & pengingat). Kanal harus dibuat **sebelum** meminta izin/token di Android 13+.
- **Handler foreground (`setNotificationHandler`)** = mengatur apakah banner/suara tetap tampil saat aplikasi sedang terbuka. Dipasang di level modul (di luar komponen) dan memakai `shouldShowBanner` + `shouldShowList` (pengganti `shouldShowAlert` yang sudah deprecated).
- **`notificationId`** = string unik yang dikembalikan `scheduleNotificationAsync`. Disimpan untuk membatalkan notifikasi tertentu lewat `cancelScheduledNotificationAsync(id)` (bukan membatalkan semua).
- **Tiga status siklus hidup saat diketuk**:
  - **Foreground** (app terbuka) → banner tampil (handler) + `addNotificationReceivedListener`.
  - **Background** (app diminimalkan) → banner di baki sistem; tap memicu `addNotificationResponseReceivedListener`.
  - **Cold start** (app mati) → tap memuat ulang app; dibaca lewat `getLastNotificationResponse()`.
- **Payload routing** = data JSON pada notifikasi, mis. `{ "screen": "/orders/[id]", "orderId": "#SB-0001" }`. Aplikasi membaca `orderId` dulu; jika ada → buka `/orders/[id]`. Jika tidak ada, baca `screen` dan cocokkan dengan daftar route yang diizinkan. Jika tidak cocok → kembali ke beranda (`/`).
- **Trigger SDK 58**:
  - Instan: `trigger` berupa `{ channelId: 'orders' }` di Android (agar masuk kanal MAX / heads-up) dan `null` di iOS.
  - 10 detik: `{ type: TIME_INTERVAL, seconds: 10, repeats: false, channelId: 'orders' }`.
  - Harian: `{ type: DAILY, hour: 8, minute: 0, channelId: 'orders' }`. Di SDK 58 tipe `DailyTriggerInput` **tidak** memiliki properti `repeats` (trigger harian memang berulang tiap hari).

---

## 4. Lokasi implementasi tiap materi

| Materi Modul 6 | File : baris | Keterangan |
|---|---|---|
| Handler foreground | `lib/notificationService.ts`:12–19 | `Notifications.setNotificationHandler` di level modul, `shouldShowBanner/List`, `shouldPlaySound` |
| Kanal Android | `lib/notificationService.ts`:22–44 | `setNotificationChannelAsync('default')` dan `('orders')`, `AndroidImportance.MAX`, getar, `lightColor` |
| Cek izin | `lib/notificationService.ts`:50–62 | `getPermissionsAsync` → `requestPermissionsAsync` bila belum granted; menghormati `canAskAgain` |
| Validasi perangkat fisik | `lib/notificationService.ts`:75–77 | `Device.isDevice` — emulator ditolak dengan pesan |
| Ambil `projectId` | `lib/notificationService.ts`:82 | `Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId` |
| Ambil token Expo | `lib/notificationService.ts`:90 | `Notifications.getExpoPushTokenAsync({ projectId })` |
| Notifikasi lokal instan | `lib/notificationService.ts`:115–123 | `scheduleNotificationAsync` dengan trigger `{ channelId }` (Android) / `null` (iOS) |
| Notifikasi terjadwal 10 detik | `lib/notificationService.ts`:125–135 | `SchedulableTriggerInputTypes.TIME_INTERVAL`, `repeats: false` |
| Pengingat harian | `lib/notificationService.ts`:137–147 | `SchedulableTriggerInputTypes.DAILY`, `hour`, `minute` |
| Batalkan per ID | `lib/notificationService.ts`:149–151 | `cancelScheduledNotificationAsync(id)` |
| Routing payload | `lib/notificationService.ts`:155–176 | Whitelist route + `orderId` → `/orders/[id]` + fallback `/` |
| Store notifikasi diterima | `lib/notificationService.ts`:190–210 | `publishReceived`, `getLatestReceived`, `subscribeReceived` |
| Listener diterima (foreground) | `app/_layout.tsx`:32 | `addNotificationReceivedListener(publishReceived)` |
| Listener respons ketukan (app hidup) | `app/_layout.tsx`:33–38 | `addNotificationResponseReceivedListener` → `routeToNotificationScreen` |
| Cold start | `app/_layout.tsx`:46–55 | `getLastNotificationResponse()` + dedupe `handledResponseId` + `clearLastNotificationResponse()` |
| Pembersihan listener | `app/_layout.tsx`:39–42 | `receivedSub.remove()`, `responseSub.remove()` di cleanup `useEffect` |
| Register screen | `app/_layout.tsx`:88 | `<Stack.Screen name="notifications" options={{ title: 'Notifikasi' }} />` |
| Tombol Beranda | `app/index.tsx`:60–62 | `<Link href="/notifications" asChild>` |
| Integrasi Admin | `app/admin.tsx`:23–40 | `advance()` kirim notifikasi lokal setelah `updateOrderStatus`; payload `{ screen: '/orders/[id]', orderId: o.id }` |
| Tombol ambil token | `app/notifications.tsx`:33–40, 156–160 | `handleRegister` → `registerForPushNotificationsAsync()` |
| Salin token | `app/notifications.tsx`:42–51, 161–163 | `Clipboard.setStringAsync` (`expo-clipboard`) |
| Tombol lokal/terjadwal/batal | `app/notifications.tsx`:53–134, 171–191 | `handleInstant`, `handleSchedule`, `handleDaily`, `handleCancel` |
| Tampilan notifikasi terakhir | `app/notifications.tsx`:31, 210–223 | `useSyncExternalStore(subscribeReceived, getLatestReceived)` |
| Panduan push remote | `app/notifications.tsx`:197–208 | Contoh payload JSON `{"screen": "/orders/[id]", "orderId": "#SB-0001"}` |
| Plugin config | `app.json`:28–34 | Plugin `expo-notifications` (`color`, `defaultChannel`) |

---

## 5. Cara kerja alur logika

**A. Notifikasi lokal instan (`handleInstant` → `sendLocalNotification`):**
```
tekan "Kirim Notifikasi Instan"
 → ensureNotificationPermission()
     → ensureAndroidChannel()  (buat kanal 'default' & 'orders')
     → getPermissionsAsync() → belum granted? requestPermissionsAsync()
     → false? tampilkan pesan izin ditolak, berhenti
 → scheduleNotificationAsync({
     content: { title, body, data: { screen: '/notifications' }, sound: 'default' },
     trigger: Android ? { channelId: 'orders' } : null   // instan
   })
 → app terbuka: setNotificationHandler menampilkan banner + audio
 → addNotificationReceivedListener memanggil publishReceived()
 → kartu "Notifikasi Terakhir Diterima" di layar Notifikasi ikut terisi
```

**B. Notifikasi terjadwal 10 detik + pembatalan (`handleSchedule`, `handleCancel`):**
```
tekan "Jadwalkan Pengingat 10 Detik"
 → izin dicek seperti di atas
 → const id = await scheduleNotificationAsync({
     content: { title: 'Pengingat Pesanan', body, data: { screen: '/orders' } },
     trigger: { type: TIME_INTERVAL, seconds: 10, repeats: false, channelId: 'orders' }
   })
 → setScheduledId(id)                    // notificationId disimpan di state + ditampilkan
 → 10 detik kemudian notifikasi muncul

tekan "Batalkan Pengingat Terjadwal" (sebelum 10 detik)
 → cancelScheduledNotificationAsync(id)  // hanya ID yang tersimpan, bukan cancelAll
 → setScheduledId(null) → notifikasi tidak pernah muncul
```

**C. Pengingat harian (`handleDaily`):**
```
tekan "Jadwalkan Pengingat Harian 08.00"
 → izin dicek
 → jika dailyId lama ada → cancelScheduledNotificationAsync(dailyId)  // hindari menumpuk
 → const id = await scheduleNotificationAsync({
     content: { title: 'Pengingat Harian', body, data: { screen: '/orders' } },
     trigger: { type: DAILY, hour: 8, minute: 0, channelId: 'orders' }
   })
 → setDailyId(id)
```

**D. Pendaftaran token push (`registerForPushNotificationsAsync`):**
```
tekan "Daftarkan & Ambil Token Push"
 → Platform web? → status 'unsupported'
 → !Device.isDevice? → status 'emulator' (token butuh perangkat fisik)
 → ensureNotificationPermission()
     → kanal Android dibuat dulu (syarat prompt Android 13+)
     → getPermissionsAsync() / requestPermissionsAsync()
     → ditolak? status 'denied'
 → projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId
     → kosong? status 'error' + pesan projectId belum diatur
 → try { const { data } = await getExpoPushTokenAsync({ projectId }) → token ExponentPushToken[...] }
   catch (err) → status 'error' + pesan asli dari Expo (mis. Expo Go Android tidak mendukung)
 → token ditampilkan (selectable) + tombol "Salin Token" (expo-clipboard)
```

**E. Perutean payload (`routeToNotificationScreen`):**
```
data = notification.request.content.data
 → orderId ada?  → router.push({ pathname: '/orders/[id]', params: { id: orderId } })
 → screen ada & ada di ALLOWED_SCREENS (/ , /orders , /notifications , /admin ,
                    /inspirasi , /bantuan , /cabang)? → router.push(screen)
 → selain itu → router.replace('/')   // fallback beranda
```
`orderId` dicek lebih dulu karena route detail butuh parameter dinamis; `screen` hanya boleh route yang dikenal (whitelist) agar payload aneh tidak membuka layar sembarang.

**F. Tiga status siklus hidup di `app/_layout.tsx` (`RootLayoutNav`):**
```
useEffect #1 (listener, aktif saat app hidup):
  addNotificationReceivedListener(publishReceived)        // notifikasi tiba di foreground
  addNotificationResponseReceivedListener(response => {    // pengguna mengetuk notifikasi
    handledResponseId.current = identifier
    routeToNotificationScreen(content.data, router)
    clearLastNotificationResponse()
  })
  cleanup: kedua subscription .remove()

useEffect #2 (cold start, jalan setelah sesi login siap: !isLoading && user):
  last = getLastNotificationResponse()                    // respons yang membuka app dari kondisi mati
  if (last && belum ditangani) {
    handledResponseId.current = identifier
    routeToNotificationScreen(content.data, router)
    clearLastNotificationResponse()
  }
```
Catatan: pada cold start, `getLastNotificationResponse()` dibaca setelah `isLoading` selesai dan user terautentikasi, supaya tidak bentrok dengan guard auth (`!user → /(auth)/login`). `clearLastNotificationResponse()` mencegah notifikasi yang sama di-route ulang saat app dibuka lagi. Kedua effect dijaga `Platform.OS === 'web'` karena API notifikasi tidak tersedia di web.

**G. Integrasi Admin (`app/admin.tsx`):**
```
tekan "Ubah Status → ..."
 → next = status berikutnya di STATUS_FLOW
 → await updateOrderStatus(o.id, next); load()
 → try {
     if (await ensureNotificationPermission())
       await sendLocalNotification({
         title: `Pesanan ${o.id} diperbarui`,
         body: `Status sekarang: ${STATUS_LABEL[next]}`,
         data: { screen: '/orders/[id]', orderId: o.id }
       })
   } catch { /* notifikasi gagal tidak menggagalkan update status */ }
 → pengguna mengetuk notifikasi → routeToNotificationScreen melihat orderId → Detail Pesanan
```
Ini melatih pola Codelab 3 (payload → layar) dengan data nyata aplikasi, dan bisa diuji tanpa internet/push remote.

---

## 6. Langkah demonstrasi di ponsel

Syarat umum: login ke aplikasi (auth guard), jalankan `npx expo start --go --clear`, scan QR dengan Expo Go.

### 6.1 Notifikasi lokal & terjadwal (bisa di Expo Go)
1. Beranda → **Notifikasi** → izin notifikasi muncul → pilih **Allow**.
2. Tekan **Kirim Notifikasi Instan** → banner notifikasi "Sablon App" muncul; kartu *Notifikasi Terakhir Diterima* terisi.
3. Tekan **Jadwalkan Pengingat 10 Detik** → ID tampil → tunggu ±10 detik → notifikasi "Pengingat Pesanan" muncul.
4. Ulangi langkah 3, lalu sebelum 10 detik tekan **Batalkan Pengingat Terjadwal** → tunggu → notifikasi tidak muncul.
5. Tekan **Jadwalkan Pengingat Harian 08.00** → ID pengingat harian tampil (tidak perlu menunggu sampai 08.00).

### 6.2 Perutean dalam aplikasi (bisa di Expo Go, tanpa internet)
1. Buat minimal satu pesanan lewat alur **Mulai Design** sampai **Kirim Pesanan** (atau pakai pesanan yang sudah ada). Catat ID-nya, mis. `#SB-0001`.
2. Beranda → **Admin** → pada kartu pesanan tekan **Ubah Status → ...** → banner "Pesanan #SB-0001 diperbarui" muncul.
3. **Foreground**: ketuk banner → aplikasi membuka **Detail Pesanan** `#SB-0001`.
4. **Background**: tekan Home/minimalkan app → di Admin (atau dari notifikasi yang sudah dijadwalkan) ketuk → app terbuka di Detail Pesanan.
5. **Cold start**: matikan app dari recent apps → buka app lewat ketukan notifikasi (mis. jadwalkan 10 detik dulu, lalu tutup app) → app memuat ulang → setelah sesi login siap → masuk **Detail Pesanan**.
6. Payload dengan `screen: "/orders"` (pengingat 10 detik / harian) → ketuk → halaman **Pesanan Saya**. Payload tanpa `screen`/`orderId` → kembali ke **Beranda**.

### 6.3 Token push & push jarak jauh (butuh prasyarat, lihat 6.4)
1. Buka **Notifikasi** → tekan **Daftarkan & Ambil Token Push** → izin → token `ExponentPushToken[...]` tampil.
2. Tekan **Salin Token** → status berubah "Tersalin!".
3. Di komputer buka `https://expo.dev/notifications` → tempel token → Judul: `Pesanan Selesai!` → Isi: `Pesanan #SB-0001 siap diambil.` → Data (JSON): `{"screen": "/orders/[id]", "orderId": "#SB-0001"}` → kirim.
4. **Foreground**: banner muncul + kartu notifikasi terakhir terisi judul/isi/data.
5. **Background / Cold start**: ketuk notifikasi di baki → masuk **Detail Pesanan** `#SB-0001`. Payload lain: `{"screen": "/orders"}` → **Pesanan Saya**; payload kosong/aneh → **Beranda**.

### 6.4 Prasyarat push jarak jauh (di luar kode — wajib disiapkan)

1. **projectId Expo** — `app.json` belum punya `expo.extra.eas.projectId`. Buat project Expo (mis. `npx eas-cli@latest init` atau project baru di expo.dev), lalu tambahkan ke `app.json`:
   ```json
   "extra": { "eas": { "projectId": "<uuid-project>" } }
   ```
   Tanpa ini tombol token menampilkan pesan error "projectId belum diatur...".
2. **Batasan Expo Go Android (SDK ≥ 53)** — `getExpoPushTokenAsync` dan push jarak jauh **tidak didukung di Expo Go Android**. Notifikasi lokal & perutean tetap jalan di Expo Go. Untuk rubrik *Pendaftaran Token Push* dan *Pengujian Push Jarak Jauh* di Android, perlu **development build** di perangkat fisik (`npx expo run:android` atau `eas build --profile development --platform android`) + setup Firebase/FCM sesuai modul bagian 3.1 (`google-services.json` dirujuk di `app.json`, service account key diunggah ke kredensial EAS). Alternatif: uji di perangkat iOS fisik dengan Expo Go. Jika belum sempat build, tunjukkan layar error yang jelas + dokumentasikan (dan tanyakan ke asisten lab).
3. **Perangkat fisik** — emulator ditolak oleh `Device.isDevice`.

---

## 7. Hasil pengujian (jujur apa adanya)

| Pengujian | Hasil |
|---|---|
| `npx expo install expo-notifications expo-device expo-clipboard` | Berhasil; versi SDK 58: `expo-notifications ~58.1.12`, `expo-device ~58.0.5`, `expo-clipboard ~58.0.4` |
| `npx tsc --noEmit` | Lulus, 0 error |
| `npx expo lint` | File yang diubah/dibuat (`lib/notificationService.ts`, `app/notifications.tsx`, `app/_layout.tsx`, `app/index.tsx`, `app/admin.tsx`): 0 error, 0 warning. Masih ada 2 error **lama** di `app/inspirasi/[id].tsx` dan `app/inspirasi/index.tsx` (react-hooks/set-state-in-effect) yang tidak disentuh dan tidak terkait Modul 6 |

**Batasan pengujian yang perlu kamu tahu:**
- **Belum diuji di ponsel sungguhan** (tidak ada perangkat/emulator di lingkungan pembuatan kode). Semua pengujian di atas hanya statis (typecheck + lint).
- **Notifikasi lokal, penjadwalan, pembatalan, dan perutean dari notifikasi lokal** seharusnya jalan di Expo Go karena tidak butuh token remote.
- **Token push & push jarak jauh** belum bisa diuji: `projectId` belum ada di `app.json` dan Expo Go Android tidak mendukung remote push sejak SDK 53. Di UI akan muncul pesan error yang jelas (bukan crash).
- Di Android 12+, penjadwalan memakai `delivery: 'bestEffort'` (default SDK); tanpa izin exact alarm, notifikasi terjadwal bisa terlambat beberapa detik/menit tergantung optimasi baterai perangkat.
- ID notifikasi terjadwal disimpan di state layar; jika layar ditutup/di-reload, ID hilang dan tombol **Batalkan** tidak tahu ID lama (notifikasi terjadwal tetap ada di sistem sampai dibatalkan lewat `cancelAllScheduledNotificationsAsync`). Untuk demo, uji jadwal lalu batal dalam satu sesi layar.

---

## 8. Contoh pertanyaan asisten + jawaban (berdasarkan kode ini)

**1. Apa beda notifikasi lokal dan push jarak jauh?**
Lokal dipicu perangkat sendiri, bisa 100% offline (contoh: pengingat 10 detik, notifikasi status pesanan dari halaman Admin). Push jarak jauh dipicu server lewat internet (contoh: dikirim dari `expo.dev/notifications` memakai ExponentPushToken).

**2. Di mana `setNotificationHandler` dipasang dan kenapa di situ?**
Di `lib/notificationService.ts`:12, di level modul (di luar komponen). Tujuannya agar perilaku foreground (banner, list, suara) berlaku global untuk semua layar; jika dipasang di dalam komponen, notifikasi yang tiba saat komponen belum ter-mount bisa tidak ditangani.

**3. Apa fungsi `shouldShowBanner` dan `shouldShowList`?**
`shouldShowBanner` menampilkan banner heads-up saat app terbuka; `shouldShowList` menampilkan di notification center/daftar. Keduanya pengganti `shouldShowAlert` yang sudah deprecated di SDK 58.

**4. Kenapa kanal Android harus dibuat sebelum meminta izin/token?**
Sejak Android 13, prompt izin notifikasi baru muncul setelah aplikasi punya minimal satu notification channel. Karena itu `ensureAndroidChannel()` dipanggil di `ensureNotificationPermission()` sebelum `requestPermissionsAsync`, dan juga sebelum `getExpoPushTokenAsync`.

**5. Apa beda kanal `default` dan `orders`?**
`default` untuk notifikasi umum, `orders` untuk status pesanan dan pengingat. Keduanya `AndroidImportance.MAX` agar tampil heads-up dengan suara/getaran. Trigger instan di Android memakai `{ channelId: 'orders' }` agar tidak jatuh ke channel fallback (yang importance-nya lebih rendah); di iOS trigger-nya `null` (instan).

**6. Apa isi kembalian `scheduleNotificationAsync` dan kenapa disimpan?**
String `identifier` unik (seperti nomor resi). Disimpan di state (`scheduledId`, `dailyId`) untuk ditampilkan dan dipakai `cancelScheduledNotificationAsync(id)` saat tombol Batalkan ditekan. Jika tidak disimpan, kita hanya bisa membatalkan semua (`cancelAllScheduledNotificationsAsync`), bukan notifikasi tertentu.

**7. Perbedaan trigger `TIME_INTERVAL` dan `DAILY` di kode ini?**
`scheduleReminder` memakai `{ type: TIME_INTERVAL, seconds: 10, repeats: false }` → sekali, 10 detik lagi. `scheduleDailyReminder` memakai `{ type: DAILY, hour: 8, minute: 0 }` → setiap hari pukul 08.00 (di SDK 58 `DailyTriggerInput` tidak punya properti `repeats`). Keduanya membawa `channelId: 'orders'`.

**8. Bagaimana token push didapat? Sebutkan 4 langkahnya.**
`registerForPushNotificationsAsync` (`lib/notificationService.ts`:71): (1) cek perangkat fisik `Device.isDevice`, (2) buat kanal Android lewat `ensureAndroidChannel()`, (3) cek/minta izin `getPermissionsAsync`/`requestPermissionsAsync`, (4) ambil `projectId` dari `Constants.expoConfig.extra.eas.projectId ?? Constants.easConfig.projectId` lalu `getExpoPushTokenAsync({ projectId })`.

**9. Kenapa harus perangkat fisik? Kenapa emulator ditolak?**
Emulator tidak punya token push perangkat keras yang sebenarnya; `Device.isDevice` akan false. Di kode langsung mengembalikan `status: 'emulator'` dengan pesan.

**10. Bagaimana perutean payload bekerja untuk tiga status siklus hidup?**
- Foreground: banner tampil → `addNotificationReceivedListener` → `publishReceived` (tampil di layar Notifikasi).
- Background/app hidup lalu diketuk: `addNotificationResponseReceivedListener` → `routeToNotificationScreen(content.data, router)` → `clearLastNotificationResponse()`.
- Cold start: setelah `isLoading` selesai dan `user` ada, `getLastNotificationResponse()` dibaca → dedupe via `handledResponseId` → route → clear.

**11. Bagaimana aturan `routeToNotificationScreen`?**
`orderId` dicek dulu → `router.push({ pathname: '/orders/[id]', params: { id: orderId } })`. Lalu `screen` dicocokkan dengan whitelist `ALLOWED_SCREENS` (`/`, `/orders`, `/notifications`, `/admin`, `/inspirasi`, `/bantuan`, `/cabang`) → `router.push(screen)`. Jika tidak ada yang cocok → `router.replace('/')`.

**12. Kenapa whitelist route, bukan langsung `router.push(screen)`?**
Payload berasal dari luar (server/notifikasi); tanpa validasi, payload aneh bisa melempar route error atau membuka layar yang tidak diinginkan. Whitelist membatasi tujuan ke layar yang dikenal dan aman.

**13. Kenapa `getLastNotificationResponse()` dibaca setelah `!isLoading && user`?**
Agar tidak bentrok dengan guard auth di `_layout.tsx` yang mengarahkan pengguna ke `/(auth)/login` saat belum ada sesi. Menunggu sesi siap membuat app sudah login saat route tujuan dijalankan.

**14. Kenapa listener harus `.remove()` di cleanup?**
Mencegah kebocoran memori dan listener ganda/zombie saat komponen di-unmount atau effect dijalankan ulang.

**15. Kenapa `getLastNotificationResponse()`/`clearLastNotificationResponse()` dan bukan versi `...Async`?**
Di SDK 58 kedua fungsi sinkron tersebut yang direkomendasikan; versi `...Async` sudah deprecated dan isinya hanya membungkus versi sinkron.

**16. Kenapa notifikasi dari Admin tidak gagal saat izin ditolak?**
`advance()` membungkus pengiriman notifikasi dengan `try/catch` dan hanya mengirim jika `ensureNotificationPermission()` true. Perubahan status pesanan sudah tersimpan sebelum notifikasi dikirim, jadi kegagalan notifikasi tidak memengaruhi data pesanan.

**17. Kenapa di `app/notifications.tsx` ada catatan Expo Go Android?**
Karena sejak SDK 53 fungsi push remote `expo-notifications` tidak tersedia di Expo Go Android; token/push remote butuh development build (atau iOS Expo Go). Notifikasi lokal tetap tersedia di Expo Go.

**18. Apa fungsi `expo-device`, `expo-constants`, `expo-clipboard` di sini?**
`expo-device` → `Device.isDevice` (perangkat fisik). `expo-constants` → membaca `projectId` dari app config. `expo-clipboard` → menyalin token ke clipboard (`setStringAsync`).

**19. Kenapa notifikasi instan memakai `{ channelId: 'orders' }` di Android, bukan `null`?**
Trigger `null` di Android memakai channel fallback (`expo_notifications_fallback_notification_channel`) yang importance-nya bukan MAX, sehingga bisa tidak heads-up. `{ channelId: 'orders' }` adalah `ChannelAwareTriggerInput` (tetap instan) yang mengarah ke kanal MAX buatan kita.

---

## 9. Contoh modifikasi kode yang mungkin diminta

| Permintaan | Yang diubah |
|---|---|
| Ganti jeda pengingat jadi 5 detik | `app/notifications.tsx`:80 `scheduleReminder(10, ...)` → `scheduleReminder(5, ...)`; sesuaikan judul tombol (baris 177) |
| Ganti jam pengingat harian jadi 19.30 | `app/notifications.tsx`:103 `scheduleDailyReminder(8, 0, ...)` → `scheduleDailyReminder(19, 30, ...)`; sesuaikan judul tombol (baris 182) |
| Ganti judul/isi notifikasi instan | `app/notifications.tsx`:61–62 |
| Ganti isi notifikasi status pesanan | `app/admin.tsx`:32–33 |
| Tambah route tujuan payload (mis. `/upload-design`) | tambahkan ke `ALLOWED_SCREENS` di `lib/notificationService.ts`:155 |
| Ubah fallback payload tak dikenal jadi `/orders` | `lib/notificationService.ts`:175 `router.replace('/')` → `router.replace('/orders')` |
| Batalkan semua notifikasi terjadwal | ganti isi `handleCancel` (`app/notifications.tsx`:117–134) memakai `Notifications.cancelAllScheduledNotificationsAsync()` (import `* as Notifications from 'expo-notifications'` dulu) |
| Matikan suara notifikasi foreground | `lib/notificationService.ts`:16 `shouldPlaySound: false` |
| Matikan getaran di kanal | `lib/notificationService.ts`:38–42 hapus/set `vibrationPattern` & `enableVibrate: false` |
| Ubah payload contoh push remote di layar | `app/notifications.tsx`:203 |
| Ganti warna aksen notifikasi Android | `app.json`:31 (`color`) dan `lightColor` di `lib/notificationService.ts`:29, 39 |
| Tambah item meja/menu ke whitelist route `(info)/...` | `ALLOWED_SCREENS` di `lib/notificationService.ts`:155 |

---

## 10. Hal yang perlu dipelajari sebelum demo

1. Jelaskan alur notifikasi instan dari tombol ditekan sampai banner muncul (izin → kanal → schedule → handler → listener).
2. Jelaskan beda `TIME_INTERVAL` dan `DAILY`, dan kenapa `repeats` tidak ada di trigger harian SDK 58.
3. Jelaskan kenapa `notificationId` harus disimpan dan beda `cancelScheduledNotificationAsync(id)` vs `cancelAllScheduledNotificationsAsync()`.
4. Sebutkan 4 langkah `registerForPushNotificationsAsync` dan kenapa `projectId` + perangkat fisik + kanal Android diperlukan.
5. Jelaskan beda `addNotificationReceivedListener` vs `addNotificationResponseReceivedListener` vs `getLastNotificationResponse()` (foreground / background tap / cold start).
6. Jelaskan aturan `routeToNotificationScreen` dan kenapa ada whitelist + fallback.
7. Jelaskan kenapa Expo Go Android tidak bisa push remote sejak SDK 53 dan apa solusinya (development build + FCM / iOS).
8. Latihan tanpa AI: ubah jeda pengingat, ubah isi notifikasi Admin, dan tambah satu route ke payload — lalu pastikan `npx tsc --noEmit` tetap bersih.
