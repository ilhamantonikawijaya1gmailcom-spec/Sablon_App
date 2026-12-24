import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { type Href } from 'expo-router';
import { Platform } from 'react-native';
import { C } from '@/utils/theme';

export const DEFAULT_CHANNEL_ID = 'default';
export const ORDER_CHANNEL_ID = 'orders';

// Handler latar depan: atur di level modul (di luar komponen) agar banner tetap tampil saat app terbuka.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Kanal Android wajib (Android 8.0+) dan harus dibuat sebelum izin/token di Android 13+.
export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL_ID, {
    name: 'Notifikasi Sablon App',
    description: 'Notifikasi umum aplikasi Sablon App',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: C.accent,
    sound: 'default',
    enableVibrate: true,
    showBadge: true,
  });
  await Notifications.setNotificationChannelAsync(ORDER_CHANNEL_ID, {
    name: 'Status Pesanan',
    description: 'Pengingat dan pembaruan status pesanan',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: C.accent,
    sound: 'default',
    enableVibrate: true,
    showBadge: true,
  });
}

const isGranted = (p: Notifications.NotificationPermissionsStatus) =>
  p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;

// Minta izin notifikasi sekali; dipakai notifikasi lokal maupun token push.
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await ensureAndroidChannel();
    const current = await Notifications.getPermissionsAsync();
    if (isGranted(current)) return true;
    if (!current.canAskAgain) return false;
    const requested = await Notifications.requestPermissionsAsync();
    return isGranted(requested);
  } catch {
    return false;
  }
}

export type PushRegistrationResult = {
  status: 'granted' | 'denied' | 'emulator' | 'unsupported' | 'error';
  token?: string;
  message: string;
};

// 4 langkah push jarak jauh: perangkat fisik -> kanal Android -> izin -> ExponentPushToken.
export async function registerForPushNotificationsAsync(): Promise<PushRegistrationResult> {
  if (Platform.OS === 'web') {
    return { status: 'unsupported', message: 'Push notification tidak didukung di web.' };
  }
  if (!Device.isDevice) {
    return { status: 'emulator', message: 'Token push hanya bisa diambil di perangkat fisik, bukan emulator.' };
  }
  const granted = await ensureNotificationPermission();
  if (!granted) {
    return { status: 'denied', message: 'Izin notifikasi ditolak. Aktifkan lewat pengaturan perangkat.' };
  }
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    return {
      status: 'error',
      message: 'projectId belum diatur di app.json (expo.extra.eas.projectId). Lihat DOKUMENTASI_MODUL6.md.',
    };
  }
  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    return { status: 'granted', token: data, message: 'Token push berhasil didapatkan.' };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    return { status: 'error', message: `Gagal mengambil token push: ${reason}` };
  }
}

export type NotificationPayload = {
  screen?: string;
  orderId?: string;
  [key: string]: unknown;
};

export type NotificationContent = {
  title: string;
  body: string;
  data?: NotificationPayload;
};

function buildContent({ title, body, data }: NotificationContent): Notifications.NotificationContentInput {
  return { title, body, data: data ?? {}, sound: 'default' };
}

// Trigger instan: di Android pakai channel 'orders' agar heads-up (trigger null jatuh ke channel fallback).
const immediateTrigger: Notifications.NotificationTriggerInput =
  Platform.OS === 'android' ? { channelId: ORDER_CHANNEL_ID } : null;

export async function sendLocalNotification(content: NotificationContent): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: buildContent(content),
    trigger: immediateTrigger,
  });
}

export async function scheduleReminder(seconds: number, content: NotificationContent): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: buildContent(content),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      repeats: false,
      channelId: ORDER_CHANNEL_ID,
    },
  });
}

export async function scheduleDailyReminder(hour: number, minute: number, content: NotificationContent): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: buildContent(content),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: ORDER_CHANNEL_ID,
    },
  });
}

export async function cancelNotification(id: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(id);
}

// --- Payload routing (dipanggil dari listener di app/_layout.tsx) ---

const ALLOWED_SCREENS = ['/', '/orders', '/notifications', '/admin', '/inspirasi', '/bantuan', '/cabang'] as const;

type NotificationRouter = {
  push: (href: Href) => void;
  replace: (href: Href) => void;
};

export function routeToNotificationScreen(data: Record<string, unknown> | null | undefined, router: NotificationRouter): void {
  const payload = data ?? {};
  const orderId = typeof payload.orderId === 'string' && payload.orderId.trim() ? payload.orderId.trim() : null;
  if (orderId) {
    router.push({ pathname: '/orders/[id]', params: { id: orderId } });
    return;
  }
  const screen = typeof payload.screen === 'string' ? payload.screen : null;
  if (screen && (ALLOWED_SCREENS as readonly string[]).includes(screen)) {
    router.push(screen as Href);
    return;
  }
  // Tujuan tidak dikenal/kosong -> kembali ke beranda.
  router.replace('/');
}

// --- Store notifikasi diterima saat app di latar depan ---

export type ReceivedNotification = {
  title: string | null;
  body: string | null;
  data: Record<string, unknown>;
  receivedAt: number;
};

let latestReceived: ReceivedNotification | null = null;
const receivedListeners = new Set<(info: ReceivedNotification) => void>();

export function publishReceived(notification: Notifications.Notification): void {
  const info: ReceivedNotification = {
    title: notification.request.content.title,
    body: notification.request.content.body,
    data: notification.request.content.data ?? {},
    receivedAt: Date.now(),
  };
  latestReceived = info;
  receivedListeners.forEach((cb) => cb(info));
}

export function getLatestReceived(): ReceivedNotification | null {
  return latestReceived;
}

export function subscribeReceived(cb: (info: ReceivedNotification) => void): () => void {
  receivedListeners.add(cb);
  return () => {
    receivedListeners.delete(cb);
  };
}
