import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import BrandLogo from '../../components/BrandLogo';
import { supabase } from '../../lib/supabase';
import { C } from '../../utils/theme';

type LoginRole = 'customer' | 'admin';

export default function LoginScreen() {
  const [roleTab, setRoleTab] = useState<LoginRole>('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const isAdminTab = roleTab === 'admin';
  const canRegister = !isAdminTab;

  const switchTab = (tab: LoginRole) => {
    if (loading) return;
    setRoleTab(tab);
    if (tab === 'admin') setIsRegistering(false);
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleAuth = async () => {
    const cleanEmail = email.trim();
    const cleanName = fullName.trim();

    if (!cleanEmail || !password) {
      setErrorMsg('Email dan password wajib diisi.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password minimal 6 karakter.');
      return;
    }
    if (isRegistering && !cleanName) {
      setErrorMsg('Nama lengkap wajib diisi saat mendaftar.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      if (isRegistering && canRegister) {
        // Pendaftaran mandiri selalu membuat akun dengan peran Pelanggan (role: 'customer').
        const { error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: cleanName,
              role: 'customer',
            },
          },
        });

        if (error) {
          setErrorMsg(error.message);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          setErrorMsg(error.message);
        }
        // Peran (Admin/Pelanggan) dibaca otomatis dari metadata akun oleh AuthContext.
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}>
          <BrandLogo width={232} />
          <Text style={styles.brandTitle}>Design Your Own Shirt</Text>
        </View>

        <View style={styles.card}>
          {/* Pilihan peran saat login (RBAC): Pelanggan atau Admin. */}
          <View style={styles.tabs}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Masuk sebagai Pelanggan"
              accessibilityState={{ selected: !isAdminTab }}
              style={[styles.tab, !isAdminTab && styles.tabActive]}
              onPress={() => switchTab('customer')}
              disabled={loading}
            >
              <Text style={[styles.tabText, !isAdminTab && styles.tabTextActive]}>Pelanggan</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Masuk sebagai Admin"
              accessibilityState={{ selected: isAdminTab }}
              style={[styles.tab, isAdminTab && styles.tabActive]}
              onPress={() => switchTab('admin')}
              disabled={loading}
            >
              <Text style={[styles.tabText, isAdminTab && styles.tabTextActive]}>Admin</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>
            {isAdminTab
              ? 'Masuk sebagai Admin'
              : isRegistering
                ? 'Daftar Akun Sablon'
                : 'Masuk ke Aplikasi'}
          </Text>
          <Text style={styles.subtitle}>
            {isAdminTab
              ? 'Gunakan akun admin untuk mengelola pesanan pelanggan di Dashboard Admin.'
              : isRegistering
                ? 'Buat akun pelanggan untuk mulai memesan kaos custom.'
                : 'Masuk sebagai pelanggan untuk membuat desain, memesan, dan melihat pesanan Anda.'}
          </Text>

          {isAdminTab && (
            <View style={styles.hintBox}>
              <Text style={styles.hintTitle}>Akun Admin Demo</Text>
              <Text style={styles.hintText}>Email: admin@sablon.app</Text>
              <Text style={styles.hintText}>Password: admin123</Text>
            </View>
          )}

          {isRegistering && canRegister && (
            <TextInput
              style={styles.input}
              placeholder="Nama Lengkap"
              placeholderTextColor="#6b7280"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
              editable={!loading}
            />
          )}

          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="#6b7280"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
          />

          <TextInput
            style={styles.input}
            placeholder="Password (min. 6 karakter)"
            placeholderTextColor="#6b7280"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            editable={!loading}
          />

          {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
          {!!infoMsg && <Text style={styles.infoText}>{infoMsg}</Text>}

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isAdminTab ? 'Masuk sebagai Admin' : isRegistering ? 'Daftar Sekarang' : 'Masuk'}
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleAuth}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>
                {isAdminTab ? 'Masuk sebagai Admin' : isRegistering ? 'Daftar Sekarang' : 'Masuk'}
              </Text>
            )}
          </TouchableOpacity>

          {canRegister && (
            <TouchableOpacity
              style={styles.switchBtn}
              onPress={() => {
                setIsRegistering(!isRegistering);
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              disabled={loading}
            >
              <Text style={styles.switchText}>
                {isRegistering
                  ? 'Sudah punya akun? Masuk di sini'
                  : 'Belum punya akun? Daftar di sini'}
              </Text>
            </TouchableOpacity>
          )}

          <Text style={styles.note}>
            Peran akun ditentukan otomatis dari akun yang masuk. Akun pelanggan tidak dapat membuka Dashboard Admin.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  brand: { marginBottom: 18 },
  brandTitle: { color: C.text, fontWeight: '800', fontSize: 26, marginTop: 10 },
  card: { backgroundColor: C.card, padding: 22, borderRadius: 18, borderWidth: 1, borderColor: C.line },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#0F0F11',
    borderRadius: 12,
    padding: 4,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: C.line,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  tabActive: { backgroundColor: C.accent },
  tabText: { color: C.sub, fontWeight: '700', fontSize: 14 },
  tabTextActive: { color: '#fff' },
  title: { fontSize: 21, fontWeight: '700', marginBottom: 6, color: '#fff' },
  subtitle: { fontSize: 13.5, color: C.sub, marginBottom: 18, lineHeight: 19 },
  hintBox: {
    backgroundColor: '#0F0F11',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.line,
    padding: 12,
    marginBottom: 14,
  },
  hintTitle: { color: '#fff', fontWeight: '700', fontSize: 13, marginBottom: 4 },
  hintText: { color: C.sub, fontSize: 12.5, fontFamily: 'monospace' },
  input: {
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: '#0F0F11',
    color: '#fff',
    borderRadius: 10,
    padding: 13,
    marginBottom: 12,
    fontSize: 15,
  },
  errorText: { color: '#FF6B6B', marginBottom: 10, fontSize: 13 },
  infoText: { color: '#7ee2a8', marginBottom: 10, fontSize: 13 },
  button: {
    backgroundColor: C.accent,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  switchBtn: { marginTop: 16, alignItems: 'center' },
  switchText: { color: '#7aa7ff', fontSize: 14, fontWeight: '500' },
  note: { color: C.sub, fontSize: 11.5, marginTop: 16, lineHeight: 16 },
});
