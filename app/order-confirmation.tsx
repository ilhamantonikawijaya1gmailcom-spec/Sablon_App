// Haptics — Device Access tambahan
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Image, ScrollView, Text, TextInput, View } from 'react-native';
import Btn from '@/components/Btn';
import PetaOsm, { type LatLng, type PetaOsmRef } from '@/components/PetaOsm';
import { useAuth } from '@/context/AuthContext';
import { useDraft } from '@/context/DraftContext';
import { getKaosColor } from '@/data/kaos';
import { notifyNewOrder } from '@/services/orderNotifications';
import { createOrder } from '@/services/orderStorage';
import { SHIRT_TYPE_LABEL } from '@/types/shirt';
import { C, s } from '@/utils/theme';
import { sendOrderToAdminWhatsApp } from '@/utils/whatsapp';

type InputRef = React.ComponentRef<typeof TextInput>;

// Titik awal peta sebelum pelanggan memilih lokasi (Indonesia - Jakarta).
const DEFAULT_MAP_CENTER: LatLng = { latitude: -6.2, longitude: 106.816666 };

export default function OrderConfirmationScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { draft, reset } = useDraft();
  const [qty, setQty] = useState(1);
  const [f, setF] = useState({ name: '', phone: '', address: '', notes: '' });
  // Titik lokasi pengiriman yang dipilih di peta OpenStreetMap (lat/lng).
  const [pos, setPos] = useState<LatLng | null>(null);
  const [locBusy, setLocBusy] = useState(false);
  const [locMsg, setLocMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  // useRef: simpan referensi input agar tombol "Next" di keyboard bisa pindah fokus (tanpa re-render).
  const phoneRef = useRef<InputRef>(null);
  const addressRef = useRef<InputRef>(null);
  const petaRef = useRef<PetaOsmRef>(null);

  // Ambil nilai draft ke variabel lokal agar penyempitan tipe tetap berlaku di dalam submit.
  const type = draft.type;
  const colorSlug = draft.color;
  const size = draft.size;
  const design = draft.design;
  const previewUri = draft.previewUri;
  const colorInfo = colorSlug ? getKaosColor(colorSlug) : undefined;

  if (!type || !colorSlug || !size || !design || !previewUri || !colorInfo) {
    return (
      <View style={[s.screen, s.pad, { justifyContent: 'center' }]}>
        <Text style={s.h2}>Data pesanan belum lengkap</Text>
        <Text style={[s.sub, { marginBottom: 8 }]}>
          Desain belum dikonfirmasi di Studio Sablon. Mulai lagi dari Katalog Kaos, lalu tekan “Lanjut Konfirmasi”.
        </Text>
        <Btn title="Kembali ke Katalog Kaos" onPress={() => router.replace('/shirt-selection')} />
      </View>
    );
  }

  // Ambil GPS perangkat untuk menggeser pin ke lokasi saat ini (butuh izin lokasi).
  const locateMe = async () => {
    if (locBusy) return;
    setLocBusy(true);
    setLocMsg('');
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        setLocMsg('Izin lokasi ditolak. Tandai lokasi manual dengan mengetuk peta.');
        return;
      }
      const cur = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const picked: LatLng = { latitude: cur.coords.latitude, longitude: cur.coords.longitude };
      setPos(picked);
      petaRef.current?.pindahPin(picked, 17);
      setLocMsg('Lokasi saat ini dipakai. Geser pin atau ketuk peta bila kurang tepat.');
    } catch {
      setLocMsg('Gagal membaca lokasi. Pastikan GPS aktif lalu coba lagi, atau tandai manual di peta.');
    } finally {
      setLocBusy(false);
    }
  };

  const submit = async () => {
    // getar saat tombol ditekan
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (!f.name.trim()) return setErr('Nama wajib diisi.');
    if (!f.phone.trim()) return setErr('Nomor WhatsApp wajib diisi.');
    if (!f.address.trim()) return setErr('Alamat wajib diisi.');
    if (!pos) return setErr('Tandai lokasi pengiriman di peta terlebih dahulu.');
    setErr('');
    setBusy(true);
    try {
      const order = await createOrder({
        customerName: f.name.trim(),
        phone: f.phone.trim(),
        address: f.address.trim(),
        latitude: pos.latitude,
        longitude: pos.longitude,
        notes: f.notes.trim(),
        shirtModel: `Kaos ${SHIRT_TYPE_LABEL[type]}`,
        shirtColor: colorSlug,
        shirtType: type,
        size,
        quantity: qty,
        // Pesanan Studio Sablon: designImage & mockupUri menunjuk pratinjau 800 × 800 yang sama.
        designImage: previewUri,
        mockupUri: previewUri,
        mockupData: {
          templateId: `kaos-${colorSlug}-${type}`,
          mode: 'studio',
          x: design.x,
          y: design.y,
          scale: design.scale,
          rot: design.rot,
          opacity: design.opacity,
          designWidth: design.width,
          designHeight: design.height,
          base: design.base,
          colorName: colorInfo.name,
          designId: design.id,
          designName: design.name,
          inkMode: design.inkMode,
          inkLabel: design.inkLabel,
          inkBlend: design.inkBlend,
          filename: design.filename,
        },
        // Kepemilikan pesanan: dipakai RBAC (pelanggan hanya melihat pesanannya sendiri).
        userId: user?.id,
        userEmail: user?.email,
      });
      // Langsung kirim data pesanan ke WhatsApp admin toko (wa.me dengan data siap kirim).
      const waOpened = await sendOrderToAdminWhatsApp(order).catch(() => false);
      // getar sukses
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      // notifikasi lokal instan ke pelanggan (hanya dikirim bila izin notifikasi sudah aktif)
      notifyNewOrder(order.id).catch(() => {});
      reset();
      router.replace({ pathname: '/order-success', params: { id: order.id, wa: waOpened ? '1' : '0' } });
    } catch (e) {
      // getar gagal
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setErr(e instanceof Error ? `Gagal menyimpan pesanan: ${e.message}` : 'Gagal menyimpan pesanan. Coba lagi.');
      setBusy(false);
    }
  };

  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const ph = C.sub;

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Image
        source={{ uri: previewUri }}
        style={{ width: '100%', aspectRatio: 1, borderRadius: 16, backgroundColor: C.card }}
        resizeMode="cover"
      />
      <View style={[s.card, { marginTop: 14 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View
            style={{
              width: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: colorInfo.swatch,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.3)',
            }}
          />
          <Text style={[s.txt, { flex: 1, fontWeight: '700', fontSize: 15, marginBottom: 0 }]}>
            {colorInfo.name} · {SHIRT_TYPE_LABEL[type]} · Size {size}
          </Text>
        </View>
        <Text style={[s.sub, { marginTop: 6 }]}>Desain: {design.name}</Text>
        <Text style={s.sub}>
          Tinta: {design.inkLabel} · Kepekatan {Math.round(design.opacity * 100)}%
        </Text>
        <Text style={[s.sub, { marginTop: 4 }]} numberOfLines={1}>
          Pratinjau 800 × 800 disimpan bersama pesanan.
        </Text>
        <Text style={[s.sub, { marginTop: 4 }]}>
          Setelah dikirim, data pesanan otomatis diteruskan ke WhatsApp Admin toko.
        </Text>
      </View>

      <View style={[s.row, { marginBottom: 12 }]}>
        <Text style={s.txt}>Jumlah</Text>
        <Btn small ghost title="−" onPress={() => setQty(Math.max(1, qty - 1))} />
        <Text style={s.txt}>{qty}</Text>
        <Btn small ghost title="+" onPress={() => setQty(qty + 1)} />
      </View>

      <TextInput
        style={s.input}
        placeholder="Nama"
        placeholderTextColor={ph}
        value={f.name}
        onChangeText={set('name')}
        returnKeyType="next"
        onSubmitEditing={() => phoneRef.current?.focus()}
      />
      <TextInput
        ref={phoneRef}
        style={s.input}
        placeholder="Nomor WhatsApp"
        placeholderTextColor={ph}
        keyboardType="phone-pad"
        value={f.phone}
        onChangeText={set('phone')}
        returnKeyType="next"
        onSubmitEditing={() => addressRef.current?.focus()}
      />
      <TextInput
        ref={addressRef}
        style={[s.input, { height: 80 }]}
        multiline
        placeholder="Alamat lengkap (nama jalan, RT/RW, patokan)"
        placeholderTextColor={ph}
        value={f.address}
        onChangeText={set('address')}
      />

      <View style={{ marginBottom: 12 }}>
        <Text style={[s.txt, { fontWeight: '700' }]}>Titik Lokasi Pengiriman di Peta</Text>
        <Text style={[s.sub, { marginBottom: 8 }]}>
          Ketuk peta untuk menandai alamat pengiriman atau geser pin. Lokasi ini dikirim ke Admin agar alamat lebih akurat.
        </Text>
        <PetaOsm
          ref={petaRef}
          initial={DEFAULT_MAP_CENTER}
          initialPin={pos}
          onPick={setPos}
          style={{
            height: 240,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: C.line,
            marginBottom: 8,
          }}
        />
        <View style={[s.row, { marginBottom: 4 }]}>
          <Btn
            small
            ghost
            title={locBusy ? 'Mencari lokasi...' : 'Pakai Lokasi Saya'}
            disabled={locBusy}
            onPress={locateMe}
          />
          {pos && (
            <Btn
              small
              ghost
              title="Hapus Pin"
              onPress={() => {
                setPos(null);
                setLocMsg('');
                petaRef.current?.hapusPin();
              }}
            />
          )}
        </View>
        {pos ? (
          <Text style={s.sub}>
            Lokasi dipilih: {pos.latitude.toFixed(6)}, {pos.longitude.toFixed(6)}
          </Text>
        ) : (
          <Text style={s.sub}>Belum ada titik lokasi. Ketuk peta untuk memilih lokasi pengiriman.</Text>
        )}
        {!!locMsg && <Text style={[s.sub, { marginTop: 4 }]}>{locMsg}</Text>}
      </View>

      <TextInput
        style={[s.input, { height: 80 }]}
        multiline
        placeholder="Catatan"
        placeholderTextColor={ph}
        value={f.notes}
        onChangeText={set('notes')}
      />
      {!!err && <Text style={s.err}>{err}</Text>}
      <Btn title={busy ? 'Mengirim...' : 'Kirim Pesanan'} disabled={busy} onPress={submit} />
    </ScrollView>
  );
}
