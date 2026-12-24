import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'sablon_push_token_v1';
const REMINDER_KEY = 'sablon_order_reminders_v1';

export type OrderReminder = {
  orderId: string;
  notificationId: string;
  kind: 'pickup';
  createdAt: string;
};

export async function getStoredPushToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setStoredPushToken(token: string): Promise<void> {
  try {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } catch {
    // abaikan kegagalan storage; token tetap bisa dipakai di sesi ini lewat state
  }
}

export async function getReminders(): Promise<OrderReminder[]> {
  try {
    const raw = await AsyncStorage.getItem(REMINDER_KEY);
    return raw ? (JSON.parse(raw) as OrderReminder[]) : [];
  } catch {
    return [];
  }
}

export async function getReminder(orderId: string): Promise<OrderReminder | null> {
  return (await getReminders()).find((r) => r.orderId === orderId) ?? null;
}

export async function saveReminder(reminder: OrderReminder): Promise<void> {
  const list = (await getReminders()).filter((r) => r.orderId !== reminder.orderId);
  await AsyncStorage.setItem(REMINDER_KEY, JSON.stringify([reminder, ...list]));
}

export async function removeReminder(orderId: string): Promise<void> {
  const list = (await getReminders()).filter((r) => r.orderId !== orderId);
  await AsyncStorage.setItem(REMINDER_KEY, JSON.stringify(list));
}
