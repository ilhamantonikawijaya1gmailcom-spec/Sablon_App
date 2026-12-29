import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Btn from '@/components/Btn';
import { supabase } from '../../lib/supabase';
import { C, F, S, s } from '@/utils/theme';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

    try {
      if (isRegistering) {
        const { data, error } = await supabase.auth.signUp({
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
        } else if (data.session) {
          Alert.alert('Berhasil', 'Akun berhasil didaftarkan! Selamat datang.');
        } else {
          Alert.alert('Berhasil', 'Akun berhasil didaftarkan. Cek email kamu untuk verifikasi, lalu masuk.');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          setErrorMsg(error.message);
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (register: boolean) => {
    if (loading || register === isRegistering) return;
    setIsRegistering(register);
    setErrorMsg(null);
  };

  return (
    <KeyboardAvoidingView
      style={st.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[
          st.content,
          { paddingTop: insets.top + S.xxxl, paddingBottom: insets.bottom + S.xxxl },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={st.wordmark}>RILL SABLON</Text>
        <Text style={[s.label, st.eyebrow]}>(01) — ACCOUNT</Text>

        <Text style={[s.displayXL, st.title]}>
          {isRegistering ? 'Buat akun baru.' : 'Masuk ke ruang desainmu.'}
        </Text>
        <Text style={[s.body, st.subtitle]}>
          {isRegistering
            ? 'Buat akun untuk mulai memesan kaos custom.'
            : 'Masuk untuk melihat pesanan dan desain Anda.'}
        </Text>

        <View style={st.segment}>
          <Pressable
            onPress={() => switchMode(false)}
            disabled={loading}
            style={[st.segItem, !isRegistering && st.segItemActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: !isRegistering }}
          >
            <Text style={[st.segTxt, !isRegistering && st.segTxtActive]}>MASUK</Text>
          </Pressable>
          <Pressable
            onPress={() => switchMode(true)}
            disabled={loading}
            style={[st.segItem, isRegistering && st.segItemActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: isRegistering }}
          >
            <Text style={[st.segTxt, isRegistering && st.segTxtActive]}>DAFTAR</Text>
          </Pressable>
        </View>

        {isRegistering && (
          <>
            <Text style={st.fieldLabel}>Nama Lengkap</Text>
            <TextInput
              style={s.input}
              placeholder="Nama lengkap"
              placeholderTextColor={C.muted}
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
              editable={!loading}
              returnKeyType="next"
            />
          </>
        )}

        <Text style={st.fieldLabel}>Email</Text>
        <TextInput
          style={s.input}
          placeholder="nama@email.com"
          placeholderTextColor={C.muted}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!loading}
          returnKeyType="next"
        />

        <Text style={st.fieldLabel}>Password</Text>
        <TextInput
          style={s.input}
          placeholder="Minimal 6 karakter"
          placeholderTextColor={C.muted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          editable={!loading}
          returnKeyType="done"
          onSubmitEditing={handleAuth}
        />

        {errorMsg && <Text style={[s.err, st.error]}>{errorMsg}</Text>}

        <Btn
          title={loading ? 'Memproses...' : isRegistering ? 'Daftar Sekarang →' : 'Masuk →'}
          onPress={handleAuth}
          disabled={loading}
          style={st.submit}
        />

        <Pressable
          onPress={() => switchMode(!isRegistering)}
          disabled={loading}
          style={st.switchBtn}
          accessibilityRole="button"
        >
          <Text style={st.switchTxt}>
            {isRegistering ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.paper },
  content: { paddingHorizontal: S.gutter, minHeight: '100%' },
  wordmark: {
    fontFamily: F.monoMedium,
    fontSize: 13,
    letterSpacing: 4,
    color: C.ink,
  },
  eyebrow: { marginTop: 8 },
  title: { marginTop: 28 },
  subtitle: { color: C.muted, marginTop: 12, marginBottom: 28 },
  segment: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: C.lineLight,
    marginBottom: 28,
  },
  segItem: {
    minHeight: 44,
    paddingVertical: 12,
    marginRight: 28,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },
  segItemActive: { borderBottomColor: C.ink },
  segTxt: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: C.muted,
  },
  segTxtActive: { color: C.ink },
  fieldLabel: { ...s.label, marginBottom: 2 },
  error: { marginTop: 4, marginBottom: 4 },
  submit: { marginTop: 20 },
  switchBtn: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  switchTxt: {
    fontFamily: F.body,
    fontSize: 13,
    color: C.ink,
    textDecorationLine: 'underline',
  },
});
