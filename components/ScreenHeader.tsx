import { Feather } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, F, S, s } from '@/utils/theme';

type Props = {
  eyebrow?: string;
  title?: string;
  back?: boolean;
  onBack?: () => void;
  fallback?: Href;
  right?: React.ReactNode;
  close?: boolean;
  dark?: boolean;
};

export default function ScreenHeader({ eyebrow, title, back, onBack, fallback, right, close, dark }: Props) {
  const router = useRouter();
  const tint = dark ? C.paper : C.ink;

  const handleBack = () => {
    if (onBack) return onBack();
    if (router.canGoBack()) return router.back();
    router.replace((fallback ?? '/') as Href);
  };

  return (
    <View style={st.wrap}>
      <View style={st.row}>
        {back ? (
          <Pressable onPress={handleBack} hitSlop={12} style={st.iconBtn} accessibilityRole="button" accessibilityLabel="Kembali">
            <Feather name="arrow-left" size={20} color={tint} />
          </Pressable>
        ) : null}
        <View style={st.flex}>
          {!!eyebrow && (
            <Text style={[s.label, dark && s.labelDark]} numberOfLines={1}>
              {eyebrow}
            </Text>
          )}
        </View>
        {right ? (
          <View style={st.right}>{right}</View>
        ) : close ? (
          <Pressable onPress={() => router.dismissTo('/')} hitSlop={12} style={st.closeBtn} accessibilityRole="button" accessibilityLabel="Tutup">
            <Text style={[st.closeTxt, dark && { color: C.paper }]}>Tutup</Text>
          </Pressable>
        ) : null}
      </View>
      {!!title && (
        <Text style={[s.displayM, { color: tint, marginTop: S.xs, marginBottom: S.sm }]}>{title}</Text>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: {
    paddingHorizontal: S.gutter,
    paddingTop: S.sm,
    paddingBottom: S.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    gap: S.sm,
  },
  flex: { flex: 1 },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -12,
  },
  closeBtn: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  closeTxt: {
    color: C.ink,
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    fontFamily: F.monoMedium,
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: S.sm },
});
