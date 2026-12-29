import { Link, useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import BrandLogo from '@/components/BrandLogo';
import Btn from '@/components/Btn';
import { ROLE_LABEL, useAuth } from '@/context/AuthContext';
import { useDraft } from '@/context/DraftContext';
import { ensureNotificationPermission } from '@/lib/notificationService';
import { C, s } from '@/utils/theme';

export default function HomeScreen() {
  const router = useRouter();
  const { reset } = useDraft();
  const { signOut, isAdmin, role, displayName, email } = useAuth();

  // Tombol "Notifikasi" di beranda sudah dihapus, jadi izin notifikasi diminta otomatis
  // setelah login agar kabar "pesanan disetujui Admin" tetap bisa tampil.
  useEffect(() => {
    ensureNotificationPermission().catch(() => {});
  }, []);

  return (
    <View style={[s.screen, { padding: 24, justifyContent: 'center' }]}>
      {/* Info User, Peran (RBAC) & Tombol Sign Out */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 28,
          paddingBottom: 14,
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(255,255,255,0.12)',
        }}
      >
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>
            Halo, {displayName || (isAdmin ? 'Admin' : 'Pelanggan')}
          </Text>
          <Text style={{ color: C.sub, fontSize: 12 }} numberOfLines={1}>
            {email}
          </Text>
          <View
            style={{
              alignSelf: 'flex-start',
              marginTop: 6,
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: isAdmin ? C.accent : 'rgba(255,255,255,0.12)',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.6 }}>
              {role ? ROLE_LABEL[role].toUpperCase() : 'TAMU'}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={signOut}
          style={{
            backgroundColor: '#dc2626',
            paddingHorizontal: 14,
            paddingVertical: 8,
            borderRadius: 8,
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>Keluar</Text>
        </TouchableOpacity>
      </View>

      {isAdmin ? (
        <>
          <BrandLogo width={190} style={{ marginBottom: 14 }} />
          <Text style={{ color: C.accent, fontWeight: '800', letterSpacing: 4 }}>SABLON APP · ADMIN</Text>
          <Text style={[s.h1, { fontSize: 34, marginVertical: 12 }]}>Dashboard Admin</Text>
          <Text style={[s.sub, { marginBottom: 24 }]}>
            Kelola pesanan masuk dari pelanggan, perbarui status pesanan, dan hubungi pelanggan lewat WhatsApp.
          </Text>
          <Btn title="Buka Dashboard Admin" onPress={() => router.push('/admin')} />
          <Link href="/inspirasi" asChild>
            <Btn title="Inspirasi Kaos" ghost />
          </Link>
          <Link href="/bantuan" asChild>
            <Btn title="Bantuan" ghost />
          </Link>
          <Text style={[s.sub, { marginTop: 18, fontSize: 12 }]}>
            Mode admin tidak dapat membuat pesanan. Fitur desain & pemesanan hanya untuk pelanggan.
          </Text>
        </>
      ) : (
        <>
          <BrandLogo width={210} style={{ marginBottom: 14 }} />
          <Text style={{ color: C.accent, fontWeight: '800', letterSpacing: 4 }}>SABLON APP</Text>
          <Text style={[s.h1, { fontSize: 38, marginVertical: 12 }]}>Design Your Own Shirt</Text>
          <Text style={[s.sub, { marginBottom: 24 }]}>
            Pilih satu dari 8 warna kaos polos, tempel desainmu di Studio Sablon, lalu pesan. Data pesanan langsung
            dikirim ke WhatsApp Admin.
          </Text>
          <Btn title="Mulai Design" onPress={() => { reset(); router.push('/shirt-selection'); }} />
          {/* Navigasi deklaratif dengan <Link>; asChild = tampilan tetap memakai tombol Btn. */}
          <Link href="/inspirasi" asChild>
            <Btn title="Inspirasi Kaos" ghost />
          </Link>
          <Link href="/orders" asChild>
            <Btn title="Pesanan Saya" ghost />
          </Link>
          <Link href="/bantuan" asChild>
            <Btn title="Bantuan" ghost />
          </Link>
        </>
      )}
    </View>
  );
}
