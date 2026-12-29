import React from 'react';
import { Image } from 'react-native';

// Rasio asli logo horizontal RILL SABLON 815 x 360.
const RATIO = 360 / 815;

// Logo horizontal untuk latar gelap (tema aplikasi). Latar PNG sudah #0F0F11
// sehingga menyatu dengan warna latar layar tanpa kotak yang terlihat.
export default function BrandLogo({ width = 210, style }: { width?: number; style?: object }) {
  return (
    <Image
      source={require('../assets/logo-horizontal-gelap.png')}
      style={[{ width, height: width * RATIO }, style]}
      resizeMode="contain"
      accessibilityLabel="Rill Sablon"
    />
  );
}
