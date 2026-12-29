import { Feather } from '@expo/vector-icons';
import { Link } from 'expo-router';
import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { helpTopics } from '@/data/helpTopics';
import { C, F, S, s } from '@/utils/theme';

const CREDIT_URL = 'https://sketchfab.com/3d-models/tshirt-5a21282b2e454d1696547148f617d3d0';
const LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/';

// Index Page dari folder bantuan -> URL: /bantuan
export default function BantuanIndexScreen() {
  return (
    <Screen header={<ScreenHeader eyebrow="(INFO) — BANTUAN" title="Pusat Bantuan" close />}>
      <Text style={[s.body, st.lead]}>Pilih topik yang ingin kamu ketahui.</Text>

      <View style={st.list}>
        {helpTopics.map((t) => (
          // Link deklaratif: asChild meneruskan navigasi ke Pressable di dalamnya.
          <Link key={t.href} href={t.href as any} asChild>
            <Pressable style={({ pressed }) => [st.row, pressed && { opacity: 0.7 }]} accessibilityRole="link">
              <Text style={st.rowTxt}>{t.label}</Text>
              <Feather name="arrow-right" size={18} color={C.ink} />
            </Pressable>
          </Link>
        ))}
      </View>

      <View style={st.credit}>
        <Text style={s.label}>Kredit Aset</Text>
        <Text style={[s.body, st.creditTxt]}>
          Video showcase: “T-shirt” by Tabbuso (Sketchfab), lisensi CC BY 4.0. Showcase dibuat dari mesh tersebut
          untuk aplikasi ini.
        </Text>
        <Pressable
          onPress={() => Linking.openURL(CREDIT_URL).catch(() => {})}
          style={st.linkBtn}
          accessibilityRole="link"
          accessibilityLabel="Sumber model di Sketchfab"
        >
          <Text style={st.linkTxt}>SUMBER MODEL ↗</Text>
        </Pressable>
        <Pressable
          onPress={() => Linking.openURL(LICENSE_URL).catch(() => {})}
          style={st.linkBtn}
          accessibilityRole="link"
          accessibilityLabel="Lisensi CC BY 4.0"
        >
          <Text style={st.linkTxt}>LISENSI CC BY 4.0 ↗</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  lead: { color: C.muted, marginBottom: S.lg },
  list: { borderTopWidth: 1, borderTopColor: C.lineLight },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.lineLight,
    paddingVertical: 14,
  },
  rowTxt: { fontFamily: F.medium, fontSize: 15, color: C.ink, flex: 1 },
  credit: {
    marginTop: S.xxxl,
    borderTopWidth: 1,
    borderTopColor: C.lineLight,
    paddingTop: S.lg,
  },
  creditTxt: { color: C.muted, fontSize: 13, lineHeight: 20, marginTop: S.sm },
  linkBtn: { minHeight: 44, justifyContent: 'center' },
  linkTxt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: C.ink,
  },
});
