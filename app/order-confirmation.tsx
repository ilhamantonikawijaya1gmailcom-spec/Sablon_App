// Haptics — Device Access tambahan
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  InputAccessoryView,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Btn from '@/components/Btn';
import DisplayTitle from '@/components/DisplayTitle';
import LocationPicker from '@/components/LocationPicker';
import MockupViewer from '@/components/MockupViewer';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import SpecList, { SpecRow } from '@/components/SpecList';
import StepIndicator from '@/components/StepIndicator';
import { emptyDraft, useDraft } from '@/context/DraftContext';
import { colorLabel } from '@/data/shirtColors';
import { findTemplate } from '@/data/shirtTemplates';
import { notifyNewOrder } from '@/services/orderNotifications';
import { createOrder } from '@/services/orderStorage';
import { OrderSideDesign } from '@/types/order';
import { SideDesign } from '@/types/shirt';
import { C, F, R, S, s } from '@/utils/theme';

type InputRef = React.ComponentRef<typeof TextInput>;
type Field = 'name' | 'phone' | 'address' | 'notes';

const ACCESSORY_ID = 'order-form-accessory';
// InputAccessoryView hanya didukung iOS; di Android/web field memakai tombol Next/Done bawaan keyboard.
const ACCESSORY_ID_IOS = Platform.OS === 'ios' ? ACCESSORY_ID : undefined;
const NEXT_FIELD: Record<Field, Field | null> = {
  name: 'phone',
  phone: 'address',
  address: 'notes',
  notes: null,
};
const FIELD_LABEL: Record<Field, string> = {
  name: 'Nama',
  phone: 'Nomor WhatsApp',
  address: 'Alamat',
  notes: 'Catatan',
};

export default function OrderConfirmationScreen() {
  const router = useRouter();
  const { draft, reset } = useDraft();
  const tpl = findTemplate(draft.type, draft.color);
  const [qty, setQty] = useState(1);
  const [f, setF] = useState({ name: '', phone: '', address: '', notes: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState<Field | null>(null);
  // Titik lokasi pengiriman yang dipilih lewat peta (opsional).
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  // Desain per sisi: depan saja, belakang saja, atau keduanya.
  const designs = draft.designs ?? emptyDraft.designs;
  const toOrderSide = (sd: SideDesign): OrderSideDesign | null =>
    sd.designUri && sd.designSize
      ? { designImage: sd.designUri, x: sd.position.x, y: sd.position.y, scale: sd.scale, designWidth: sd.designSize.w, designHeight: sd.designSize.h }
      : null;
  const frontOrder = toOrderSide(designs.front);
  const backOrder = toOrderSide(designs.back);
  // useRef: simpan referensi input agar tombol "Next" di keyboard bisa pindah fokus (tanpa re-render).
  const nameRef = useRef<InputRef>(null);
  const phoneRef = useRef<InputRef>(null);
  const addressRef = useRef<InputRef>(null);
  const notesRef = useRef<InputRef>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // Posisi vertikal tiap field di dalam ScrollView, dipakai untuk menggulir field ke atas keyboard.
  const fieldY = useRef<Partial<Record<Field, number>>>({});
  const focusedRef = useRef<Field | null>(null);
  // Setelah keyboard benar-benar tampil (area ScrollView sudah menyusut), gulir ulang field yang aktif
  // ke atas keyboard. Saat onFocus, keyboard belum tampil sehingga batas gulir masih sempit.
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      const field = focusedRef.current;
      if (!field) return;
      const y = fieldY.current[field] ?? 0;
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 96), animated: true });
    });
    return () => sub.remove();
  }, []);
  if (!tpl || !draft.size || (!frontOrder && !backOrder)) {
    return (
      <Screen header={<ScreenHeader eyebrow="(04) / (04) — KONFIRMASI" back fallback="/mockup-editor" />}>
        <Text style={s.body}>Data pesanan belum lengkap.</Text>
      </Screen>
    );
  }
  const refs: Record<Field, React.RefObject<InputRef | null>> = {
    name: nameRef,
    phone: phoneRef,
    address: addressRef,
    notes: notesRef,
  };
  const scrollToField = (field: Field) => {
    const y = fieldY.current[field] ?? 0;
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 96), animated: true });
  };
  const onFieldFocus = (field: Field) => {
    focusedRef.current = field;
    setFocused(field);
    scrollToField(field);
  };
  const onFieldBlur = (field: Field) => {
    if (focusedRef.current === field) focusedRef.current = null;
    setFocused((cur) => (cur === field ? null : cur));
  };
  const goNext = () => {
    const next = focused ? NEXT_FIELD[focused] : null;
    if (next) refs[next].current?.focus();
  };
  const nextField = focused ? NEXT_FIELD[focused] : null;
  const submit = async () => {
    // getar saat tombol ditekan
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (!f.name.trim()) return setErr('Nama wajib diisi.');
    if (!f.phone.trim()) return setErr('Nomor WhatsApp wajib diisi.');
    setErr(''); setBusy(true);
    try {
      const primarySide = frontOrder ? 'front' : 'back';
      const primary = (frontOrder ?? backOrder)!;
      const orderDesigns: Partial<Record<'front' | 'back', OrderSideDesign>> = {};
      if (frontOrder) orderDesigns.front = frontOrder;
      if (backOrder) orderDesigns.back = backOrder;
      const order = await createOrder({
        customerName: f.name.trim(), phone: f.phone.trim(), address: f.address.trim(), notes: f.notes.trim(),
        shirtModel: tpl.name, shirtColor: tpl.color, shirtType: tpl.type, size: draft.size!, quantity: qty,
        designImage: primary.designImage,
        mockupData: { templateId: tpl.id, x: primary.x, y: primary.y, scale: primary.scale, designWidth: primary.designWidth, designHeight: primary.designHeight },
        designSide: primarySide,
        designs: orderDesigns,
        latitude: location?.latitude,
        longitude: location?.longitude,
      });
      // getar sukses
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      notifyNewOrder(order.id).catch(() => {});
      reset();
      router.replace({ pathname: '/order-success', params: { id: order.id } });
    } catch (e) {
      // getar gagal
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setErr(e instanceof Error ? e.message : 'Gagal menyimpan pesanan. Coba lagi.'); setBusy(false);
    }
  };
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const ph = C.muted;
  return (
    <>
      <Screen
        keyboardAvoiding
        scrollRef={scrollRef}
        keyboardShouldPersistTaps="handled"
        header={<ScreenHeader eyebrow="(04) / (04) — KONFIRMASI" back fallback="/mockup-editor" />}
        footer={
          <>
            <StepIndicator step={4} />
            <Btn
              title={busy ? 'Mengirim...' : 'Kirim Pesanan →'}
              disabled={busy}
              onPress={submit}
              style={{ marginTop: 0 }}
            />
          </>
        }
      >
        <DisplayTitle size="l">Hampir jadi.</DisplayTitle>
        <Text style={[s.body, st.lead]}>Periksa mockup dan lengkapi data pengiriman.</Text>

        {frontOrder && (
          <View style={st.mockupBlock}>
            {!!backOrder && <Text style={[s.label, st.mockupLabel]}>Depan</Text>}
            <MockupViewer
              template={tpl}
              side="front"
              designImage={frontOrder.designImage}
              designSize={{ w: frontOrder.designWidth, h: frontOrder.designHeight }}
              position={{ x: frontOrder.x, y: frontOrder.y }}
              scale={frontOrder.scale}
              size={draft.size}
            />
          </View>
        )}
        {backOrder && (
          <View style={[st.mockupBlock, !!frontOrder && { marginTop: S.lg }]}>
            {!!frontOrder && <Text style={[s.label, st.mockupLabel]}>Belakang</Text>}
            <MockupViewer
              template={tpl}
              side="back"
              designImage={backOrder.designImage}
              designSize={{ w: backOrder.designWidth, h: backOrder.designHeight }}
              position={{ x: backOrder.x, y: backOrder.y }}
              scale={backOrder.scale}
              size={draft.size}
            />
          </View>
        )}

        <SpecList style={st.specs}>
          <SpecRow label="Model" value={tpl.name} />
          <SpecRow label="Warna" value={colorLabel(tpl.color)} />
          <SpecRow label="Sisi" value={frontOrder && backOrder ? 'Depan & Belakang' : frontOrder ? 'Depan' : 'Belakang'} />
          <SpecRow label="Ukuran" value={draft.size} />
          <SpecRow
            label="Jumlah"
            value={
              <View style={st.qtyRow}>
                <Pressable
                  onPress={() => setQty(Math.max(1, qty - 1))}
                  style={st.qtyBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Kurangi jumlah"
                >
                  <Feather name="minus" size={16} color={C.ink} />
                </Pressable>
                <Text style={st.qtyVal}>{qty}</Text>
                <Pressable
                  onPress={() => setQty(qty + 1)}
                  style={st.qtyBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Tambah jumlah"
                >
                  <Feather name="plus" size={16} color={C.ink} />
                </Pressable>
              </View>
            }
            last
          />
        </SpecList>

        <Text style={st.groupLabel}>Kontak</Text>
        <View onLayout={(e) => { fieldY.current.name = e.nativeEvent.layout.y; }}>
          <TextInput
            ref={nameRef}
            style={s.input}
            placeholder="Nama"
            placeholderTextColor={ph}
            value={f.name}
            onChangeText={set('name')}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => phoneRef.current?.focus()}
            inputAccessoryViewID={ACCESSORY_ID_IOS}
            autoCapitalize="words"
            onFocus={() => onFieldFocus('name')}
            onBlur={() => onFieldBlur('name')}
          />
        </View>
        <View onLayout={(e) => { fieldY.current.phone = e.nativeEvent.layout.y; }}>
          <TextInput
            ref={phoneRef}
            style={s.input}
            placeholder="Nomor WhatsApp"
            placeholderTextColor={ph}
            keyboardType="phone-pad"
            value={f.phone}
            onChangeText={set('phone')}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => addressRef.current?.focus()}
            inputAccessoryViewID={ACCESSORY_ID_IOS}
            onFocus={() => onFieldFocus('phone')}
            onBlur={() => onFieldBlur('phone')}
          />
        </View>

        <Text style={st.groupLabel}>Pengiriman</Text>
        <View onLayout={(e) => { fieldY.current.address = e.nativeEvent.layout.y; }}>
          <TextInput
            ref={addressRef}
            style={[s.input, st.multiline]}
            multiline
            placeholder="Alamat"
            placeholderTextColor={ph}
            value={f.address}
            onChangeText={set('address')}
            textAlignVertical="top"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => notesRef.current?.focus()}
            inputAccessoryViewID={ACCESSORY_ID_IOS}
            onFocus={() => onFieldFocus('address')}
            onBlur={() => onFieldBlur('address')}
          />
        </View>

        <LocationPicker value={location} onChange={setLocation} />

        <Text style={st.groupLabel}>Catatan</Text>
        <View onLayout={(e) => { fieldY.current.notes = e.nativeEvent.layout.y; }}>
          <TextInput
            ref={notesRef}
            style={[s.input, st.multiline]}
            multiline
            placeholder="Catatan (opsional)"
            placeholderTextColor={ph}
            value={f.notes}
            onChangeText={set('notes')}
            textAlignVertical="top"
            returnKeyType="done"
            submitBehavior="blurAndSubmit"
            onSubmitEditing={Keyboard.dismiss}
            inputAccessoryViewID={ACCESSORY_ID_IOS}
            onFocus={() => onFieldFocus('notes')}
            onBlur={() => onFieldBlur('notes')}
          />
        </View>

        {!!err && <Text style={s.err}>{err}</Text>}
      </Screen>

      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID={ACCESSORY_ID}>
          <View style={st.accessory}>
            <Text style={st.accessoryLabel} numberOfLines={1}>
              {focused ? FIELD_LABEL[focused].toUpperCase() : 'KONTAK'}
            </Text>
            <View style={st.accessoryRow}>
              {!!nextField && (
                <Pressable
                  onPress={goNext}
                  hitSlop={6}
                  style={({ pressed }) => [st.kbBtn, pressed && { opacity: 0.6 }]}
                  accessibilityRole="button"
                  accessibilityLabel="Berikutnya"
                >
                  <Text style={st.kbBtnTxt}>BERIKUTNYA</Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => Keyboard.dismiss()}
                hitSlop={6}
                style={({ pressed }) => [st.kbBtn, st.kbBtnDone, pressed && { opacity: 0.7 }]}
                accessibilityRole="button"
                accessibilityLabel="Selesai"
              >
                <Text style={[st.kbBtnTxt, st.kbBtnDoneTxt]}>SELESAI</Text>
              </Pressable>
            </View>
          </View>
        </InputAccessoryView>
      )}
    </>
  );
}

const st = StyleSheet.create({
  lead: { color: C.muted, marginTop: S.sm, marginBottom: S.xl },
  mockupBlock: { width: '100%' },
  mockupLabel: { marginBottom: 8 },
  specs: { marginTop: S.xl },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  qtyBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.lineLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyVal: { fontFamily: F.monoMedium, fontSize: 15, color: C.ink, minWidth: 20, textAlign: 'center' },
  groupLabel: { ...s.label, marginTop: S.xl, marginBottom: 4 },
  multiline: { minHeight: 88 },
  // Toolbar kecil di atas keyboard (iOS): BERIKUTNYA pindah ke field berikutnya, SELESAI menutup keyboard.
  accessory: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: C.paperAlt,
    borderTopWidth: 1,
    borderTopColor: C.lineLight,
  },
  accessoryLabel: {
    flex: 1,
    fontFamily: F.mono,
    fontSize: 10,
    letterSpacing: 1.2,
    color: C.muted,
  },
  accessoryRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  kbBtn: {
    minHeight: 34,
    paddingHorizontal: 14,
    borderRadius: R.control,
    borderWidth: 1,
    borderColor: C.lineLight,
    backgroundColor: C.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kbBtnDone: { backgroundColor: C.ink, borderColor: C.ink },
  kbBtnTxt: {
    fontFamily: F.mono,
    fontSize: 10,
    letterSpacing: 1.2,
    color: C.ink,
  },
  kbBtnDoneTxt: { color: C.paper },
});
