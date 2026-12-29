import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { DesignSide, ShirtTemplate as T } from '../types/shirt';

const abs = (l: string, t: string, w: string, h: string, extra: object = {}): any =>
  ({ position: 'absolute', left: l, top: t, width: w, height: h, ...extra });

// Render kaos polos asli (satu gambar per warna & sisi, rasio 1 : 1.15).
// Ukuran gambar diberi angka eksplisit (bukan absoluteFill / 100%) agar tidak tampil ter-zoom di Fabric RN 0.88.
export default function ShirtTemplate({ template, side = 'front', width, height }: {
  template: T; side?: DesignSide; width: number; height: number;
}) {
  const src = side === 'back' && template.backImage ? template.backImage : template.image;
  if (src) {
    return <Image source={src} style={{ width, height }} resizeMode="cover" />;
  }
  const black = template.color === 'black';
  const fill = black ? '#151517' : '#F1F1F1';
  const collar = black ? '#2A2B2D' : '#D8D6D1';
  const o = template.type === 'oversize';
  return (
    <View style={StyleSheet.absoluteFill}>
      <View style={abs(o ? '14%' : '20%', '10%', o ? '72%' : '60%', '86%', { backgroundColor: fill, borderRadius: 6 })} />
      <View style={abs(o ? '0%' : '6%', '10%', o ? '24%' : '20%', '24%', { backgroundColor: fill, borderRadius: 4, transform: [{ rotate: '12deg' }] })} />
      <View style={abs(o ? '76%' : '74%', '10%', o ? '24%' : '20%', '24%', { backgroundColor: fill, borderRadius: 4, transform: [{ rotate: '-12deg' }] })} />
      <View style={abs('40%', '6%', '20%', '8%', { backgroundColor: collar, borderRadius: 40 })} />
    </View>
  );
}
