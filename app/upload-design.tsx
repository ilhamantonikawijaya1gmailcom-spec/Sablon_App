import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import DesignUploader from '@/components/DesignUploader';
import DisplayTitle from '@/components/DisplayTitle';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import SideToggle from '@/components/SideToggle';
import StepIndicator from '@/components/StepIndicator';
import { emptyDraft, useDraft } from '@/context/DraftContext';
import { C, F, S, s } from '@/utils/theme';

export default function UploadDesignScreen() {
  const router = useRouter();
  const { draft, update, updateSide } = useDraft();
  const [err, setErr] = useState('');
  const designs = draft.designs ?? emptyDraft.designs;
  const side = draft.activeSide ?? 'front';
  const current = designs[side];
  const frontDone = !!designs.front.designUri;
  const backDone = !!designs.back.designUri;
  const hasAny = frontDone || backDone;
  const other: typeof side = side === 'front' ? 'back' : 'front';

  const goNext = () => {
    if (!hasAny) return setErr('Upload minimal satu desain (depan atau belakang).');
    setErr('');
    // Jika sisi yang sedang dibuka belum ada desainnya, buka mockup di sisi yang sudah terisi.
    if (!current.designUri) update({ activeSide: other });
    router.push('/mockup-editor');
  };

  return (
    <Screen
      header={<ScreenHeader eyebrow="(02) / (04) — UPLOAD DESAIN" back fallback="/shirt-selection" />}
      footer={
        <>
          <StepIndicator step={2} />
          <Btn title="Gunakan Design →" onPress={goNext} style={{ marginTop: 0 }} />
        </>
      }
    >
      <DisplayTitle size="l">Masukkan desainmu.</DisplayTitle>
      <Text style={[s.body, st.lead]}>
        Format gambar apa pun: PNG, JPG, WebP, GIF, BMP, HEIC, dan lainnya. PNG transparan hasilnya paling bagus.
      </Text>

      {!draft.type || !draft.color || !draft.size ? (
        <Pressable onPress={() => router.replace('/shirt-selection')} style={st.warn} accessibilityRole="button">
          <Text style={[s.body, { color: C.accent }]}>Model, warna, atau ukuran belum dipilih. Ketuk untuk memilih kaos dulu.</Text>
        </Pressable>
      ) : null}

      <View style={st.sideHead}>
        <Text style={s.label}>Sisi kaos</Text>
        <Text style={s.monoMuted}>{side === 'back' ? 'BELAKANG' : 'DEPAN'}</Text>
      </View>
      <SideToggle
        value={side}
        onChange={(v) => { setErr(''); update({ activeSide: v }); }}
        marks={{ front: frontDone, back: backDone }}
      />
      <Text style={[s.sub, st.sideHint]}>
        Isi salah satu sisi saja (depan atau belakang), atau isi keduanya.
      </Text>

      <DesignUploader
        key={side}
        uri={current.designUri}
        size={current.designSize}
        onPicked={(uri, w, h) => {
          setErr('');
          updateSide(side, { designUri: uri, designSize: { w, h }, position: { x: 0, y: 0 }, scale: 1 });
        }}
        onClear={() => { setErr(''); updateSide(side, { designUri: null, designSize: null, position: { x: 0, y: 0 }, scale: 1 }); }}
      />

      {(frontDone || backDone) && (
        <View style={st.summary}>
          <Text style={s.label}>Status desain</Text>
          <View style={st.summaryRow}>
            <Text style={[st.summaryTxt, frontDone && st.summaryOn]}>Depan {frontDone ? '✓' : '—'}</Text>
            <Text style={[st.summaryTxt, backDone && st.summaryOn]}>Belakang {backDone ? '✓' : '—'}</Text>
          </View>
        </View>
      )}

      {!!err && <Text style={[s.err, st.err]}>{err}</Text>}

      <Pressable
        onPress={() => router.back()}
        hitSlop={8}
        style={st.back}
        accessibilityRole="button"
        accessibilityLabel="Kembali"
      >
        <Text style={st.backTxt}>← Kembali</Text>
      </Pressable>

      <Text style={s.sub}>
        Setelah upload, kamu bisa mengatur posisi dan ukuran desain di atas kaos (depan dan/atau belakang).
      </Text>
    </Screen>
  );
}

const st = StyleSheet.create({
  lead: { color: C.muted, marginTop: S.sm, marginBottom: S.xxl },
  warn: { marginBottom: S.lg },
  sideHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: S.sm },
  sideHint: { marginTop: S.sm, marginBottom: S.lg },
  summary: { marginBottom: S.lg },
  summaryRow: { flexDirection: 'row', gap: 20, marginTop: 6 },
  summaryTxt: { fontFamily: F.mono, fontSize: 11, letterSpacing: 0.8, color: C.muted },
  summaryOn: { color: C.ink },
  err: { marginTop: 0, marginBottom: S.md },
  back: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginBottom: S.md },
  backTxt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: C.ink,
    textTransform: 'uppercase',
  },
});
