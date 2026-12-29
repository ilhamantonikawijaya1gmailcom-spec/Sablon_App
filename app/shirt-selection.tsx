import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import DisplayTitle from '@/components/DisplayTitle';
import MockupViewer from '@/components/MockupViewer';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import ShirtSelector from '@/components/ShirtSelector';
import SideToggle from '@/components/SideToggle';
import SizeSelector from '@/components/SizeSelector';
import StepIndicator from '@/components/StepIndicator';
import { useDraft } from '@/context/DraftContext';
import { colorLabel } from '@/data/shirtColors';
import { findTemplate } from '@/data/shirtTemplates';
import { C, R, S, s } from '@/utils/theme';

const POSTER = require('@/assets/images/tshirt-color-showcase-poster.png');

export default function ShirtSelectionScreen() {
  const router = useRouter();
  const { draft, update } = useDraft();
  const [err, setErr] = useState('');
  const [previewW, setPreviewW] = useState(0);
  const tpl = findTemplate(draft.type, draft.color);
  const side = draft.activeSide ?? 'front';
  const next = () => {
    if (!draft.type || !draft.color) return setErr('Pilih model dan warna kaos.');
    if (!draft.size) return setErr('Pilih ukuran.');
    setErr(''); router.push('/upload-design');
  };
  const setModel = (p: any) => {
    const t = findTemplate(p.type ?? draft.type, p.color ?? draft.color);
    update({ ...p, size: draft.size && t && !t.availableSizes.includes(draft.size) ? null : draft.size });
  };
  return (
    <Screen
      header={<ScreenHeader eyebrow="(01) / (04) — PILIH KAOS" back fallback="/" />}
      footer={
        <>
          <StepIndicator step={1} />
          <Btn title="Lanjutkan →" onPress={next} style={{ marginTop: 0 }} />
        </>
      }
    >
      <DisplayTitle size="l">Pilih kanvasmu.</DisplayTitle>
      <Text style={[s.body, st.lead]}>
        Tentukan model, warna, dan ukuran sebelum upload desain.
      </Text>

      <View style={st.preview} onLayout={(e) => setPreviewW(e.nativeEvent.layout.width)}>
        {tpl ? (
          <>
            <MockupViewer
              template={tpl}
              side={side}
              position={{ x: 0, y: 0 }}
              scale={1}
              size={draft.size ?? tpl.availableSizes[0]}
            />
            <View style={st.sideWrap}>
              <SideToggle value={side} onChange={(v) => update({ activeSide: v })} />
            </View>
          </>
        ) : (
          <View style={st.placeholder}>
            {previewW > 0 && (
              <Image
                source={POSTER}
                style={{ width: previewW, height: (previewW * 10) / 16 }}
                resizeMode="contain"
              />
            )}
            <Text style={[s.label, st.placeholderTxt]}>Pilih model & warna</Text>
          </View>
        )}
        <Text style={[s.monoMuted, st.previewMeta]}>
          {tpl
            ? `${tpl.name.toUpperCase()} · ${colorLabel(tpl.color).toUpperCase()} · ${side === 'back' ? 'BELAKANG' : 'DEPAN'}`
            : 'STUDIO PREVIEW'}
        </Text>
      </View>

      <View style={st.form}>
        <ShirtSelector type={draft.type} color={draft.color} onType={(type) => setModel({ type })} onColor={(color) => setModel({ color })} />
        <SizeSelector value={draft.size} available={tpl?.availableSizes} onChange={(size) => update({ size })} />
      </View>

      {!!err && <Text style={[s.err, st.err]}>{err}</Text>}
    </Screen>
  );
}

const st = StyleSheet.create({
  lead: { color: C.muted, marginTop: S.sm, marginBottom: S.xl },
  preview: { marginBottom: S.xxl },
  placeholder: {
    width: '100%',
    aspectRatio: 16 / 10,
    backgroundColor: C.paperAlt,
    borderWidth: 1,
    borderColor: C.lineLight,
    borderRadius: R.media,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  placeholderTxt: { position: 'absolute', bottom: 14 },
  sideWrap: { marginTop: S.md },
  previewMeta: { marginTop: S.sm, letterSpacing: 1.2 },
  form: { gap: 8 },
  err: { marginTop: S.md },
});
