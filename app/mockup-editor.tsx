import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import MockupViewer from '@/components/MockupViewer';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import SideToggle from '@/components/SideToggle';
import StepIndicator from '@/components/StepIndicator';
import { emptyDraft, useDraft } from '@/context/DraftContext';
import { colorLabel } from '@/data/shirtColors';
import { findTemplate } from '@/data/shirtTemplates';
import { C, F, S, s } from '@/utils/theme';
import { clamp, clampPosition, MAX_SCALE, MIN_SCALE } from '@/utils/mockupUtils';

const POS_STEP = 0.03;
const SCALE_STEP = 0.1;

type IconName = React.ComponentProps<typeof Feather>['name'];

function RoundBtn({ icon, onPress, label }: { icon: IconName; onPress: () => void; label: string }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [st.round, pressed && { opacity: 0.7 }]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Feather name={icon} size={20} color={C.paper} />
    </Pressable>
  );
}

export default function MockupEditorScreen() {
  const router = useRouter();
  const { draft, update, updateSide } = useDraft();
  const tpl = findTemplate(draft.type, draft.color);
  const designs = draft.designs ?? emptyDraft.designs;
  const side = draft.activeSide ?? 'front';
  const frontDone = !!designs.front.designUri;
  const backDone = !!designs.back.designUri;
  const hasAny = frontDone || backDone;
  if (!tpl || !draft.size || !hasAny) {
    return (
      <Screen
        bg="dark"
        header={<ScreenHeader dark eyebrow="(03) / (04) — ATUR MOCKUP" back fallback="/upload-design" />}
      >
        <Text style={[s.body, { color: C.mutedDark }]}>Data design belum lengkap. Kembali dan lengkapi dulu.</Text>
      </Screen>
    );
  }
  const current = designs[side];
  const d = current.designSize;
  const hasDesign = !!current.designUri && !!d;
  const move = (dx: number, dy: number) => {
    if (!hasDesign || !d) return;
    updateSide(side, { position: clampPosition({ x: current.position.x + dx, y: current.position.y + dy }, current.scale, tpl, d) });
  };
  const resize = (delta: number) => {
    if (!hasDesign || !d) return;
    const scale = clamp(current.scale + delta, MIN_SCALE, MAX_SCALE);
    updateSide(side, { scale, position: clampPosition(current.position, scale, tpl, d) });
  };
  return (
    <Screen
      scroll
      bg="dark"
      noPad
      keyboardShouldPersistTaps="handled"
      header={<ScreenHeader dark eyebrow="(03) / (04) — ATUR MOCKUP" back fallback="/upload-design" />}
      footer={
        <>
          <StepIndicator step={3} dark />
          <Btn tone="dark" title="Konfirmasi Design →" onPress={() => router.push('/order-confirmation')} style={{ marginTop: 0 }} />
        </>
      }
    >
      <View style={st.metaRow}>
        <Text style={s.labelDark}>
          {tpl.name.toUpperCase()} · {colorLabel(tpl.color).toUpperCase()} · {draft.size} · {side === 'back' ? 'BELAKANG' : 'DEPAN'}
        </Text>
      </View>
      <View style={st.canvas}>
        <MockupViewer
          dark
          template={tpl}
          designImage={current.designUri}
          designSize={d}
          position={current.position}
          scale={current.scale}
          size={draft.size}
          side={side}
          showArea
        />
        <View style={st.sideWrap}>
          <SideToggle
            dark
            value={side}
            onChange={(v) => update({ activeSide: v })}
            marks={{ front: frontDone, back: backDone }}
          />
        </View>

        {!hasDesign && (
          <View style={st.empty}>
            <Text style={st.emptyTxt}>
              Belum ada desain di sisi {side === 'back' ? 'belakang' : 'depan'}.
            </Text>
            <Pressable
              onPress={() => { update({ activeSide: side }); router.back(); }}
              style={st.emptyBtn}
              accessibilityRole="button"
              accessibilityLabel={`Upload desain ${side === 'back' ? 'belakang' : 'depan'}`}
            >
              <Text style={st.emptyBtnTxt}>UPLOAD DESAIN {side === 'back' ? 'BELAKANG' : 'DEPAN'}</Text>
            </Pressable>
          </View>
        )}
      </View>

      {hasDesign && (
        <View style={st.sheet}>
          <View style={st.sheetRow}>
            <RoundBtn icon="minus" onPress={() => resize(-SCALE_STEP)} label="Perkecil desain" />
            <View style={st.readout}>
              <Text style={s.labelDark}>Skala</Text>
              <Text style={st.readoutVal}>{Math.round(current.scale * 100)}%</Text>
            </View>
            <RoundBtn icon="plus" onPress={() => resize(SCALE_STEP)} label="Perbesar desain" />
          </View>

          <View style={[st.sheetRow, st.moveRow]}>
            <RoundBtn icon="arrow-left" onPress={() => move(-POS_STEP, 0)} label="Geser ke kiri" />
            <RoundBtn icon="arrow-up" onPress={() => move(0, -POS_STEP)} label="Geser ke atas" />
            <RoundBtn icon="arrow-down" onPress={() => move(0, POS_STEP)} label="Geser ke bawah" />
            <RoundBtn icon="arrow-right" onPress={() => move(POS_STEP, 0)} label="Geser ke kanan" />
          </View>

          <View style={st.textRow}>
            <Pressable
              onPress={() => updateSide(side, { position: { x: 0, y: 0 } })}
              style={st.textBtn}
              accessibilityRole="button"
            >
              <Text style={st.textBtnTxt}>TENGAH</Text>
            </Pressable>
            <View style={st.textDivider} />
            <Pressable
              onPress={() => updateSide(side, { position: { x: 0, y: 0 }, scale: 1 })}
              style={st.textBtn}
              accessibilityRole="button"
            >
              <Text style={st.textBtnTxt}>RESET</Text>
            </Pressable>
          </View>
        </View>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  metaRow: {
    paddingHorizontal: S.gutter,
    paddingBottom: S.md,
  },
  canvas: {
    paddingHorizontal: S.md,
  },
  sideWrap: {
    marginTop: S.md,
  },
  empty: {
    marginTop: S.lg,
    padding: S.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: C.lineDark,
    borderRadius: 8,
    alignItems: 'center',
    gap: S.md,
  },
  emptyTxt: {
    fontFamily: F.body,
    fontSize: 13,
    color: C.mutedDark,
    textAlign: 'center',
  },
  emptyBtn: {
    minHeight: 40,
    paddingHorizontal: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: C.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBtnTxt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.3,
    color: C.paper,
  },
  sheet: {
    marginTop: S.lg,
    backgroundColor: C.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: 1,
    borderColor: C.lineDark,
    paddingHorizontal: S.gutter,
    paddingTop: S.xxl,
    paddingBottom: S.xl,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  moveRow: {
    marginTop: S.lg,
    justifyContent: 'space-between',
    gap: 12,
  },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: C.lineDark,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.ink,
  },
  readout: {
    alignItems: 'center',
    gap: 4,
  },
  readoutVal: {
    fontFamily: F.monoMedium,
    fontSize: 15,
    letterSpacing: 1,
    color: C.paper,
  },
  textRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: S.xl,
  },
  textBtn: {
    minHeight: 44,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  textBtnTxt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: C.paper,
  },
  textDivider: {
    width: 1,
    height: 14,
    backgroundColor: C.lineDark,
  },
});
