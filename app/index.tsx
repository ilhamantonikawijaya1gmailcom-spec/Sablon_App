import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Btn from '@/components/Btn';
import DisplayTitle from '@/components/DisplayTitle';
import EyebrowLabel from '@/components/EyebrowLabel';
import Screen from '@/components/Screen';
import Section from '@/components/Section';
import SpecList, { SpecRow } from '@/components/SpecList';
import VideoHero from '@/components/VideoHero';
import { useAuth } from '@/context/AuthContext';
import { useDraft } from '@/context/DraftContext';
import { getShirts } from '@/services/productService';
import { ShirtProduct } from '@/types/product';
import { C, F, R, S, s } from '@/utils/theme';

const POSTER = require('@/assets/images/tshirt-color-showcase-poster.png');
const CREDIT_URL = 'https://sketchfab.com/3d-models/tshirt-5a21282b2e454d1696547148f617d3d0';

const STEPS = [
  { n: '01', title: 'Pilih kaos', body: 'Tentukan model, warna, dan ukuran.' },
  { n: '02', title: 'Upload desain', body: 'PNG, JPG, WebP, GIF, dan lainnya.' },
  { n: '03', title: 'Atur mockup', body: 'Geser dan atur skala di atas kaos.' },
  { n: '04', title: 'Kirim pesanan', body: 'Isi kontak dan alamat pengiriman.' },
];

const SPECS = [
  { k: 'Ukuran', v: 'S–XL (Regular) · M–OVERSIZE (Oversize)' },
  { k: 'Warna', v: '8 warna: Pure White, Jet Black, Navy Blue, Bright Red, Pastel Blue, Forest Green, Yellow, Light Grey' },
  { k: 'Area Cetak', v: 'Depan atau belakang kaos' },
  { k: 'Proses', v: 'Sablon manual' },
];

export default function HomeScreen() {
  const router = useRouter();
  const { reset } = useDraft();
  const { user, signOut } = useAuth();
  const name = user?.user_metadata?.full_name || 'Pelanggan';
  const { width } = useWindowDimensions();
  // Ukuran angka eksplisit untuk gambar (lebar konten = layar - padding kiri/kanan Screen).
  const cardW = Math.max(0, width - S.gutter * 2);
  const innerW = Math.max(0, cardW - 2); // kurangi border kartu 1px kiri/kanan
  const lookH = Math.round((innerW * 9) / 16);

  // Ambil 2 referensi terbaru dari API untuk pratinjau di section (04) Inspirasi.
  const [refs, setRefs] = useState<ShirtProduct[]>([]);
  const [refsLoading, setRefsLoading] = useState(true);
  useEffect(() => {
    let active = true;
    getShirts()
      .then((res) => { if (active) setRefs(res.success ? res.data.slice(0, 2) : []); })
      .catch(() => { if (active) setRefs([]); })
      .finally(() => { if (active) setRefsLoading(false); });
    return () => { active = false; };
  }, []);
  const hasRefs = refs.length >= 2 && innerW > 0;

  return (
    <Screen
      tabBar
      header={
        <View style={st.top}>
          <Text style={st.wordmark}>RILL SABLON</Text>
          <Pressable
            onPress={() => router.push('/akun')}
            hitSlop={8}
            style={st.topLink}
            accessibilityRole="button"
            accessibilityLabel="Buka Akun"
          >
            <Feather name="user" size={16} color={C.ink} />
            <Text style={st.topLinkTxt}>AKUN</Text>
          </Pressable>
        </View>
      }
    >
      <EyebrowLabel style={st.heroEyebrow}>(01) — CUSTOM SCREEN PRINTING</EyebrowLabel>
      <DisplayTitle size="xl">
        Kaos kosong.{'\n'}
        <Text style={s.displayItalic}>Cerita milikmu.</Text>
      </DisplayTitle>
      <Text style={[s.body, st.heroBody]}>
        Upload desainmu, lihat mockup di atas kaos, lalu kirim pesanan. Tanpa langkah yang rumit.
      </Text>

      <View style={st.videoWrap}>
        <VideoHero />
      </View>

      <Btn
        pill
        title="Mulai Design →"
        onPress={() => {
          reset();
          router.push('/shirt-selection');
        }}
        style={st.heroCta}
      />

      <Section number="02" label="Cara Kerja" title="Dari ide ke kaos, empat langkah.">
        <View style={st.grid}>
          {STEPS.map((item) => (
            <View key={item.n} style={st.gridCell}>
              <Text style={st.stepNum}>{item.n}</Text>
              <Text style={st.stepTitle}>{item.title}</Text>
              <Text style={st.stepBody}>{item.body}</Text>
            </View>
          ))}
        </View>
      </Section>

      <View style={st.darkBlock}>
        <Section number="03" label="What's Inside" title="Spesifikasi kaos." dark>
          <SpecList dark>
            {SPECS.map((sp, i) => (
              <SpecRow key={sp.k} label={sp.k} value={sp.v} dark last={i === SPECS.length - 1} />
            ))}
          </SpecList>
        </Section>
      </View>

      <Section number="04" label="Inspirasi" title="Referensi desain.">
        <Pressable
          onPress={() => router.push('/inspirasi')}
          style={({ pressed }) => [st.lookbook, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
          accessibilityLabel="Jelajahi referensi desain"
        >
          {hasRefs ? (
            <View style={st.lookbookImgs}>
              {refs.map((r) => (
                <Image
                  key={r.id}
                  source={{ uri: r.thumbnail }}
                  style={{ width: innerW / 2, height: lookH }}
                  resizeMode="cover"
                />
              ))}
            </View>
          ) : refsLoading ? (
            <View style={{ width: innerW, height: lookH, backgroundColor: C.paperAlt }} />
          ) : innerW > 0 ? (
            <Image source={POSTER} style={{ width: innerW, height: lookH }} resizeMode="contain" />
          ) : (
            <View style={st.lookbookImg} />
          )}
          <View style={st.lookbookRow}>
            <View style={{ flex: 1 }}>
              <Text style={st.lookbookTitle}>Jelajahi katalog</Text>
              <Text style={s.sub}>Lihat referensi kaos, lalu mulai desainmu sendiri.</Text>
            </View>
            <Feather name="arrow-up-right" size={20} color={C.ink} />
          </View>
        </Pressable>
      </Section>

      <Section number="05" label="Pesanan Aktif" title="Pantau pesananmu.">
        <Pressable
          onPress={() => router.push('/orders')}
          style={({ pressed }) => [st.linkRow, pressed && { opacity: 0.7 }]}
          accessibilityRole="button"
          accessibilityLabel="Lihat semua pesanan"
        >
          <View style={{ flex: 1 }}>
            <Text style={st.linkTitle}>Lihat semua pesanan</Text>
            <Text style={s.sub}>Status diproses admin hingga siap diambil.</Text>
          </View>
          <Feather name="arrow-right" size={20} color={C.ink} />
        </Pressable>
      </Section>

      <View style={st.footer}>
        <EyebrowLabel style={{ marginBottom: 8 }}>Akun</EyebrowLabel>
        <DisplayTitle size="m">Halo, {name}</DisplayTitle>
        <Text style={[s.monoMuted, st.email]} numberOfLines={1}>{user?.email}</Text>

        <View style={st.footerLinks}>
          <Pressable onPress={() => router.push('/notifications')} hitSlop={8} style={st.footerLink} accessibilityRole="button">
            <Text style={st.footerLinkTxt}>NOTIFIKASI</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/bantuan')} hitSlop={8} style={st.footerLink} accessibilityRole="button">
            <Text style={st.footerLinkTxt}>BANTUAN</Text>
          </Pressable>
          <Pressable onPress={signOut} hitSlop={8} style={st.footerLink} accessibilityRole="button">
            <Text style={[st.footerLinkTxt, { color: C.accent }]}>KELUAR</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => Linking.openURL(CREDIT_URL).catch(() => {})}
          hitSlop={8}
          style={st.credit}
          accessibilityRole="link"
          accessibilityLabel="Kredit video: T-shirt oleh Tabbuso, lisensi CC BY 4.0"
        >
          <Text style={st.creditTxt}>
            Video: “T-shirt” by Tabbuso — CC BY 4.0
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: S.gutter,
    paddingTop: S.md,
    paddingBottom: S.sm,
    minHeight: 52,
  },
  wordmark: {
    fontFamily: F.monoMedium,
    fontSize: 13,
    letterSpacing: 4,
    color: C.ink,
  },
  topLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingLeft: 12,
  },
  topLinkTxt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: C.ink,
  },
  heroEyebrow: { marginTop: S.lg },
  heroBody: { color: C.muted, marginTop: S.md },
  videoWrap: { marginTop: S.xl, marginBottom: S.xs },
  heroCta: { marginTop: S.lg, alignSelf: 'flex-start', paddingHorizontal: 28 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderBottomWidth: 1,
    borderBottomColor: C.lineLight,
  },
  gridCell: {
    width: '50%',
    paddingVertical: 18,
    paddingRight: 12,
    borderTopWidth: 1,
    borderTopColor: C.lineLight,
  },
  stepNum: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: C.accent,
    marginBottom: 10,
  },
  stepTitle: {
    fontFamily: F.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: C.ink,
    marginBottom: 4,
  },
  stepBody: {
    fontFamily: F.body,
    fontSize: 13,
    lineHeight: 19,
    color: C.muted,
  },
  darkBlock: {
    marginHorizontal: -S.gutter,
    marginTop: S.xxxl,
    paddingHorizontal: S.gutter,
    paddingTop: 16,
    paddingBottom: 40,
    backgroundColor: C.ink,
  },
  lookbook: {
    borderWidth: 1,
    borderColor: C.lineLight,
    borderRadius: R.media,
    overflow: 'hidden',
    backgroundColor: C.paperAlt,
  },
  lookbookImg: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: C.paperAlt,
  },
  lookbookImgs: {
    flexDirection: 'row',
    backgroundColor: C.paperAlt,
  },
  lookbookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: C.paper,
    borderTopWidth: 1,
    borderTopColor: C.lineLight,
  },
  lookbookTitle: {
    fontFamily: F.semibold,
    fontSize: 15,
    color: C.ink,
    marginBottom: 4,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.lineLight,
    minHeight: 44,
  },
  linkTitle: {
    fontFamily: F.semibold,
    fontSize: 15,
    color: C.ink,
    marginBottom: 4,
  },
  footer: {
    marginTop: 48,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: C.lineLight,
  },
  email: { marginTop: 4 },
  footerLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 24,
    marginTop: 20,
  },
  footerLink: {
    minHeight: 44,
    justifyContent: 'center',
  },
  footerLinkTxt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: C.ink,
  },
  credit: {
    marginTop: 20,
    minHeight: 32,
    justifyContent: 'center',
  },
  creditTxt: {
    fontFamily: F.mono,
    fontSize: 10,
    lineHeight: 16,
    color: C.muted,
  },
});
