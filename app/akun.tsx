import { Feather } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DisplayTitle from '@/components/DisplayTitle';
import EyebrowLabel from '@/components/EyebrowLabel';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { useAuth } from '@/context/AuthContext';
import { useDraft } from '@/context/DraftContext';
import { getUserRole } from '@/lib/roles';
import { resetLocalData } from '@/services/resetService';
import { C, F, S, s } from '@/utils/theme';

type IconName = React.ComponentProps<typeof Feather>['name'];
type LinkItem = { label: string; caption: string; href: Href; icon: IconName };

const LINKS: LinkItem[] = [
  { label: 'Notifikasi', caption: 'Atur push dan pengingat pengambilan', href: '/notifications', icon: 'bell' },
  { label: 'Bantuan', caption: 'Panduan, ukuran, dan kredit aset', href: '/bantuan', icon: 'help-circle' },
];
// Menu Admin hanya tampil untuk user dengan role "admin" (role-based access control).
const ADMIN_LINK: LinkItem = { label: 'Admin', caption: 'Kelola status antrean pesanan', href: '/admin', icon: 'sliders' };

export default function AkunScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { reset: resetDraft } = useDraft();
  const [resetting, setResetting] = useState(false);
  const name = user?.user_metadata?.full_name || 'Pelanggan';
  const role = getUserRole(user);
  const isAdminUser = role === 'admin';
  const links = isAdminUser ? [...LINKS, ADMIN_LINK] : LINKS;

  const runReset = async () => {
    setResetting(true);
    try {
      await resetLocalData();
      resetDraft();
      if (Platform.OS === 'web') {
        window.alert('Semua data lokal sudah dihapus.');
      } else {
        Alert.alert('Selesai', 'Semua data lokal (pesanan, favorit, pengingat, token push) sudah dihapus.');
      }
    } catch {
      Alert.alert('Gagal', 'Sebagian data gagal dihapus. Coba lagi.');
    } finally {
      setResetting(false);
    }
  };
  // Reset data lokal (pesanan, favorit, pengingat, token push) tanpa menghapus akun/login.
  const confirmReset = () => {
    const msg =
      'Semua pesanan, favorit, pengingat, dan token push di perangkat ini akan dihapus. Akun dan sesi login tidak terpengaruh.';
    if (Platform.OS === 'web') {
      if (window.confirm(msg)) runReset();
      return;
    }
    Alert.alert('Hapus semua data?', msg, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => { runReset(); } },
    ]);
  };

  return (
    <Screen tabBar header={<ScreenHeader eyebrow="(ACCOUNT)" title="Akun" />}>
      <EyebrowLabel>Masuk sebagai</EyebrowLabel>
      <DisplayTitle size="m" style={st.name}>Halo, {name}</DisplayTitle>
      <Text style={st.email} numberOfLines={1}>{user?.email}</Text>
      <Text style={st.role}>Peran akun: {isAdminUser ? 'Admin' : 'Pelanggan'}</Text>

      <View style={st.list}>
        {links.map((l) => (
          <Pressable
            key={l.label}
            onPress={() => router.push(l.href)}
            style={({ pressed }) => [st.row, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
            accessibilityLabel={l.label}
          >
            <Feather name={l.icon} size={18} color={C.ink} />
            <View style={{ flex: 1 }}>
              <Text style={st.rowTitle}>{l.label}</Text>
              <Text style={s.sub}>{l.caption}</Text>
            </View>
            <Feather name="arrow-up-right" size={18} color={C.ink} />
          </Pressable>
        ))}
      </View>

      <Pressable onPress={signOut} style={st.logout} accessibilityRole="button" accessibilityLabel="Keluar">
        <Text style={st.logoutTxt}>KELUAR</Text>
      </Pressable>

      <Pressable
        onPress={confirmReset}
        disabled={resetting}
        style={st.reset}
        accessibilityRole="button"
        accessibilityLabel="Hapus semua data lokal"
      >
        <Text style={st.resetTxt}>{resetting ? 'MENGHAPUS...' : 'HAPUS SEMUA DATA'}</Text>
        <Text style={s.sub}>Reset pesanan, favorit, pengingat, dan token push di perangkat ini.</Text>
      </Pressable>
    </Screen>
  );
}

const st = StyleSheet.create({
  name: { marginTop: S.sm },
  email: { ...s.monoMuted, marginTop: 4 },
  role: {
    fontFamily: F.mono,
    fontSize: 10,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: C.muted,
    marginTop: 8,
  },
  list: { marginTop: S.xxl, borderTopWidth: 1, borderTopColor: C.lineLight },
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.lineLight,
  },
  rowTitle: { fontFamily: F.semibold, fontSize: 15, color: C.ink, marginBottom: 3 },
  logout: {
    alignSelf: 'flex-start',
    minHeight: 48,
    justifyContent: 'center',
    marginTop: S.xxl,
  },
  logoutTxt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: C.accent,
  },
  reset: {
    alignSelf: 'stretch',
    marginTop: S.lg,
    paddingTop: S.lg,
    borderTopWidth: 1,
    borderTopColor: C.lineLight,
    minHeight: 48,
  },
  resetTxt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: C.muted,
    marginBottom: 4,
  },
});
