import { StatusBar } from 'expo-status-bar';
import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, S } from '@/utils/theme';
import BottomTabBar from './BottomTabBar';

type Bg = 'paper' | 'alt' | 'dark';

type Props = {
  children: React.ReactNode;
  scroll?: boolean;
  bg?: Bg;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  tabBar?: boolean;
  keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
  contentStyle?: ViewStyle;
  noPad?: boolean;
  // Ref ke ScrollView agar layar bisa menggulir otomatis ke field yang sedang difokuskan.
  scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>>;
  // Angkat konten + footer di atas keyboard (iOS). Android memakai adjustResize bawaan.
  keyboardAvoiding?: boolean;
  // Pull-to-refresh pada ScrollView (dipakai layar Pesanan & Admin).
  refreshing?: boolean;
  onRefresh?: () => void;
};

export default function Screen({
  children,
  scroll = true,
  bg = 'paper',
  header,
  footer,
  tabBar,
  keyboardShouldPersistTaps,
  contentStyle,
  noPad,
  scrollRef,
  keyboardAvoiding,
  refreshing,
  onRefresh,
}: Props) {
  const insets = useSafeAreaInsets();
  const dark = bg === 'dark';
  const bgColor = dark ? C.ink : bg === 'alt' ? C.paperAlt : C.paper;
  const bottomPad = (tabBar ? 104 : S.huge) + (footer ? 24 : 0);

  const body = (
    <>
      {header}
      {scroll ? (
        <ScrollView
          ref={scrollRef}
          style={st.flex}
          contentContainerStyle={[
            { paddingHorizontal: noPad ? 0 : S.gutter, paddingTop: noPad ? 0 : S.md, paddingBottom: bottomPad },
            contentStyle,
          ]}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh
              ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={C.ink} colors={[C.ink]} />
              : undefined
          }
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[st.flex, contentStyle]}>{children}</View>
      )}
      {footer ? (
        <View
          style={[
            st.footer,
            {
              backgroundColor: bgColor,
              borderTopColor: dark ? C.lineDark : C.lineLight,
              paddingBottom: Math.max(insets.bottom, 12) + 8,
            },
          ]}
        >
          {footer}
        </View>
      ) : null}
      {tabBar ? <BottomTabBar /> : null}
    </>
  );

  // Padding status bar dipasang di dalam (bukan di root) supaya KeyboardAvoidingView tetap setinggi layar
  // penuh — perhitungan tinggi keyboard-nya memakai koordinat layar, jadi frame KAV harus mulai dari y = 0.
  const content = <View style={[st.flex, { paddingTop: insets.top }]}>{body}</View>;

  return (
    <View style={[st.root, { backgroundColor: bgColor }]}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {keyboardAvoiding ? (
        <KeyboardAvoidingView style={st.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  footer: {
    paddingHorizontal: S.gutter,
    paddingTop: S.md,
    borderTopWidth: 1,
  },
});
