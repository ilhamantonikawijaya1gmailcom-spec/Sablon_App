import { InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif/400Regular';
import { InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif/400Regular_Italic';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono/500Medium';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { DraftProvider } from '@/context/DraftContext';
import { publishReceived, routeToNotificationScreen } from '@/lib/notificationService';
import { isSupabaseConfigured } from '@/lib/supabase';
import { C, F } from '@/utils/theme';

function RootLayoutNav() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const handledResponseId = useRef<string | null>(null);
  const pendingPayload = useRef<Record<string, unknown> | null>(null);
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      router.replace('/');
    }
  }, [user, isLoading, segments, router]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const receivedSub = Notifications.addNotificationReceivedListener(publishReceived);
    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const { identifier, content } = response.notification.request;
      handledResponseId.current = identifier;
      Notifications.clearLastNotificationResponse();
      // Belum login? tunda perutean sampai sesi siap agar tujuan tidak hilang tertimpa ke halaman login.
      if (!userRef.current) {
        pendingPayload.current = content.data ?? {};
        return;
      }
      routeToNotificationScreen(content.data, router);
    });
    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [router]);

  useEffect(() => {
    if (Platform.OS === 'web' || isLoading || !user) return;
    if (pendingPayload.current) {
      const data = pendingPayload.current;
      pendingPayload.current = null;
      routeToNotificationScreen(data, router);
      return;
    }
    const last = Notifications.getLastNotificationResponse();
    if (!last) return;
    const { identifier, content } = last.notification.request;
    if (handledResponseId.current === identifier) return;
    handledResponseId.current = identifier;
    Notifications.clearLastNotificationResponse();
    routeToNotificationScreen(content.data, router);
  }, [isLoading, user, router]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.paper }}>
        <ActivityIndicator size="large" color={C.ink} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: C.paper },
        }}
      >
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="shirt-selection" options={{ headerShown: false }} />
        <Stack.Screen name="upload-design" options={{ headerShown: false }} />
        <Stack.Screen name="mockup-editor" options={{ headerShown: false }} />
        <Stack.Screen name="order-confirmation" options={{ headerShown: false }} />
        <Stack.Screen
          name="order-success"
          options={{ headerShown: false, headerBackVisible: false, gestureEnabled: false }}
        />
        <Stack.Screen name="orders/index" options={{ headerShown: false }} />
        <Stack.Screen name="orders/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="admin" options={{ headerShown: false }} />
        <Stack.Screen name="notifications" options={{ headerShown: false }} />
        <Stack.Screen name="inspirasi/index" options={{ headerShown: false }} />
        <Stack.Screen name="inspirasi/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="akun" options={{ headerShown: false }} />
        {/* Route group (info) tidak muncul di URL: tetap /bantuan. Dibuka sebagai modal, header diatur layout bantuan sendiri. */}
        <Stack.Screen name="(info)/bantuan" options={{ presentation: 'modal', headerShown: false }} />
      </Stack>
    </>
  );
}

// Root layout: dibungkus AuthProvider & DraftProvider lalu semua halaman dikelola oleh <Stack>.
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
  });

  if (!fontsLoaded && !fontError) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.paper }}>
        <ActivityIndicator size="large" color={C.ink} />
      </View>
    );
  }

  // Build APK tanpa environment variable Supabase (mis. lupa set di EAS) tidak boleh crash diam-diam:
  // tampilkan pesan yang jelas supaya konfigurasi bisa diperbaiki lalu build ulang.
  if (!isSupabaseConfigured) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: C.paper }}>
        <StatusBar style="dark" />
        <Text style={{ fontFamily: F.semibold, fontSize: 20, color: C.ink, marginBottom: 8 }}>
          Konfigurasi belum lengkap
        </Text>
        <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.muted }}>
          EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY belum diatur. Isi di file .env untuk
          mode development, atau atur di EAS environment variables untuk build APK, lalu build ulang.
        </Text>
      </View>
    );
  }

  return (
    <AuthProvider>
      <DraftProvider>
        <RootLayoutNav />
      </DraftProvider>
    </AuthProvider>
  );
}
