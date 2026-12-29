import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { DraftProvider } from '@/context/DraftContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { publishReceived, routeToNotificationScreen } from '@/lib/notificationService';
import { notifyOrderUpdate } from '@/services/orderNotifications';
import { subscribeToUserOrders } from '@/services/orderStorage';
import { C } from '@/utils/theme';

// RBAC: route khusus admin dan route khusus pelanggan.
const ADMIN_ONLY_ROUTES = ['admin'];
const CUSTOMER_ONLY_ROUTES = ['shirt-selection', 'mockup-editor', 'order-confirmation', 'order-success'];

function RootLayoutNav() {
  const { user, isLoading, isAdmin } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const handledResponseId = useRef<string | null>(null);
  const pendingPayload = useRef<Record<string, unknown> | null>(null);
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Realtime lintas HP: saat Admin mengubah status pesanan dari perangkat lain, pelanggan
  // langsung menerima notifikasi lokal ("Pesanan Disetujui Admin", "Proses Sablon", dst).
  const userId = user?.id;
  useEffect(() => {
    if (!userId || isAdmin) return;
    const unsubscribe = subscribeToUserOrders(userId, (event) => {
      if (event.type === 'UPDATE' && event.order) {
        notifyOrderUpdate(event.order.id, event.order.status).catch(() => {});
      }
    });
    return unsubscribe;
  }, [userId, isAdmin]);

  useEffect(() => {
    if (isLoading) return;

    const top = segments[0];
    const inAuthGroup = top === '(auth)';

    // Belum login: semua halaman selain (auth) diarahkan ke halaman login.
    if (!user) {
      if (!inAuthGroup) router.replace('/(auth)/login');
      return;
    }
    // Sudah login tetapi membuka halaman (auth): kembali ke beranda.
    if (inAuthGroup) {
      router.replace('/');
      return;
    }

    // Kontrol akses berbasis peran (RBAC).
    if (isAdmin) {
      const isCustomerOnly =
        CUSTOMER_ONLY_ROUTES.includes(top) || (top === 'orders' && segments.length === 1);
      if (isCustomerOnly) router.replace('/admin');
      return;
    }
    if (ADMIN_ONLY_ROUTES.includes(top)) {
      router.replace('/');
    }
  }, [user, isAdmin, isLoading, segments, router]);

  // Penerima notifikasi (foreground) + respons ketukan (app hidup: foreground/background).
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

  // Perutean setelah sesi siap: payload tertunda (tap saat belum login) atau cold start (app mati).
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
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg }}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerTintColor: '#fff',
          headerStyle: { backgroundColor: C.bg },
          contentStyle: { backgroundColor: C.bg },
        }}
      >
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="shirt-selection" options={{ title: 'Katalog Kaos' }} />
        <Stack.Screen name="mockup-editor" options={{ title: 'Studio Sablon' }} />
        <Stack.Screen name="order-confirmation" options={{ title: 'Konfirmasi Pesanan' }} />
        <Stack.Screen
          name="order-success"
          options={{ title: 'Berhasil', headerBackVisible: false, gestureEnabled: false }}
        />
        <Stack.Screen name="orders/index" options={{ title: 'Pesanan Saya' }} />
        <Stack.Screen name="orders/[id]" options={{ title: 'Detail Pesanan' }} />
        <Stack.Screen name="admin" options={{ title: 'Dashboard Admin' }} />
        <Stack.Screen name="notifications" options={{ title: 'Pengaturan Notifikasi' }} />
        <Stack.Screen name="inspirasi/index" options={{ title: 'Inspirasi Kaos' }} />
        <Stack.Screen name="inspirasi/[id]" options={{ title: 'Detail Inspirasi' }} />
        {/* Route group (info) tidak muncul di URL: tetap /bantuan. Dibuka sebagai modal, header diatur layout bantuan sendiri. */}
        <Stack.Screen name="(info)/bantuan" options={{ presentation: 'modal', headerShown: false }} />
      </Stack>
    </>
  );
}

// Root layout: dibungkus AuthProvider & DraftProvider lalu semua halaman dikelola oleh <Stack>.
export default function RootLayout() {
  return (
    <AuthProvider>
      <DraftProvider>
        <RootLayoutNav />
      </DraftProvider>
    </AuthProvider>
  );
}