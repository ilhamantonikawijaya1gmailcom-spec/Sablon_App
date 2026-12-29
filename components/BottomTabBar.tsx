import { Feather } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '@/utils/theme';

type IconName = React.ComponentProps<typeof Feather>['name'];

const TABS: {
  key: string;
  label: string;
  icon: IconName;
  href: '/' | '/inspirasi' | '/orders' | '/akun';
  match: (p: string) => boolean;
}[] = [
  { key: 'home', label: 'Beranda', icon: 'home', href: '/', match: (p) => p === '/' || p === '' },
  { key: 'inspirasi', label: 'Inspirasi', icon: 'grid', href: '/inspirasi', match: (p) => p.startsWith('/inspirasi') },
  { key: 'orders', label: 'Pesanan', icon: 'layers', href: '/orders', match: (p) => p.startsWith('/orders') },
  { key: 'akun', label: 'Akun', icon: 'user', href: '/akun', match: (p) => p.startsWith('/akun') },
];

export default function BottomTabBar() {
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const insets = useSafeAreaInsets();
  return (
    <View style={[st.bar, { paddingBottom: Math.max(insets.bottom, 6) }]}>
      {TABS.map((t) => {
        const active = t.match(pathname);
        return (
          <Pressable
            key={t.key}
            onPress={() => {
              if (!active) router.replace(t.href);
            }}
            style={st.tab}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={t.label}
          >
            <Feather name={t.icon} size={20} color={active ? C.ink : C.muted} />
            <Text style={[st.label, active && st.labelActive]}>{t.label.toUpperCase()}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: C.paper,
    borderTopWidth: 1,
    borderTopColor: C.lineLight,
    paddingTop: 6,
    paddingHorizontal: 8,
    zIndex: 10,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    fontFamily: F.mono,
    fontSize: 9.5,
    letterSpacing: 1.2,
    color: C.muted,
  },
  labelActive: {
    color: C.ink,
  },
});
