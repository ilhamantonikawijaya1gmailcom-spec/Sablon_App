import { Feather } from '@expo/vector-icons';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Btn from '@/components/Btn';
import DisplayTitle from '@/components/DisplayTitle';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { resolveHelp } from '@/data/helpTopics';
import { C, F, S, s } from '@/utils/theme';

// Catch-All Route: satu file menangani banyak tingkat path di bawah /bantuan,
// mis. /bantuan/cara-pesan, /bantuan/ukuran, /bantuan/ukuran/regular.
export default function BantuanDetailScreen() {
  const router = useRouter();
  // Untuk [...slug], nilainya berupa array (bisa string saja jika hanya 1 tingkat di beberapa platform).
  const { slug } = useLocalSearchParams<{ slug: string | string[] }>();
  const parts = Array.isArray(slug) ? slug : slug ? [slug] : [];
  const page = resolveHelp(parts);

  // canGoBack: kalau halaman dibuka langsung (tanpa riwayat), ganti ke daftar topik.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/bantuan'));

  return (
    <Screen header={<ScreenHeader eyebrow="(INFO) — PANDUAN" back onBack={goBack} fallback="/bantuan" close />}>
      <Text style={st.crumb}>/bantuan/{parts.join('/')}</Text>
      {page ? (
        <>
          <DisplayTitle size="l" style={st.title}>{page.title}</DisplayTitle>
          <View style={st.body}>
            {page.body.map((line) => (
              <Text key={line} style={st.para}>{line}</Text>
            ))}
          </View>
          {page.links?.map((l) => (
            <Link key={l.href} href={l.href as any} asChild>
              <Pressable style={({ pressed }) => [st.row, pressed && { opacity: 0.7 }]} accessibilityRole="link">
                <Text style={st.rowTxt}>{l.label}</Text>
                <Feather name="arrow-right" size={18} color={C.ink} />
              </Pressable>
            </Link>
          ))}
        </>
      ) : (
        <>
          <DisplayTitle size="m">Halaman tidak ditemukan</DisplayTitle>
          <Text style={[s.body, st.notFound]}>Topik bantuan yang kamu cari belum tersedia.</Text>
          <Btn title="Ke Daftar Bantuan" onPress={() => router.replace('/bantuan')} style={{ marginTop: S.lg }} />
        </>
      )}
      <Pressable onPress={goBack} hitSlop={8} style={st.back} accessibilityRole="button">
        <Text style={st.backTxt}>← Kembali</Text>
      </Pressable>
    </Screen>
  );
}

const st = StyleSheet.create({
  crumb: { ...s.monoMuted, marginBottom: S.md },
  title: { marginBottom: S.lg },
  body: { marginBottom: S.md },
  para: { fontFamily: F.body, fontSize: 15, lineHeight: 24, color: C.ink, marginBottom: 12 },
  notFound: { color: C.muted, marginTop: S.sm },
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
  back: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginTop: S.xxl },
  backTxt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: C.ink,
  },
});
