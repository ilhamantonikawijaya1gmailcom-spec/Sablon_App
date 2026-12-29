import { Stack } from 'expo-router';
import React from 'react';
import { C } from '@/utils/theme';

// Layout Page + Nested Stack: semua halaman Bantuan punya Stack sendiri.
// Stack ini dibuka sebagai modal dari root layout (presentation: 'modal').
export default function BantuanLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: C.paper },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Bantuan' }} />
      <Stack.Screen name="[...slug]" options={{ title: 'Panduan' }} />
    </Stack>
  );
}
