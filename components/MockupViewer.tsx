import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { getTemplate } from '../data/shirtTemplates';
import { isDarkShirt } from '../data/shirtColors';
import { Order, OrderSideDesign } from '../types/order';
import { DesignSide, DesignSize, ShirtTemplate as T, Size } from '../types/shirt';
import { ASPECT, getDesignRect, getPrintBox } from '../utils/mockupUtils';
import { C, F, R } from '../utils/theme';
import ShirtTemplate from './ShirtTemplate';

type Props = {
  template: T; designImage?: string | null; designSize?: DesignSize | null;
  position: { x: number; y: number }; scale: number; size: Size; showArea?: boolean;
  side?: DesignSide; dark?: boolean;
};

// Container responsive (width 100%), desain = overlay position:absolute di atas render kaos.
// - Kaos terang: desain di-multiply agar menyatu dengan lipatan & bayangan kain.
// - Kaos gelap/pekat: desain normal + lapisan kilau kain (screen) dari render yang sama.
export default function MockupViewer({ template, designImage, designSize, position, scale, size, showArea, side = 'front', dark }: Props) {
  const [W, setW] = useState(0);
  const rect = W && designSize ? getDesignRect(template, size, W, designSize, position, scale) : null;
  const box = getPrintBox(template, size, W);
  const H = W * ASPECT;
  const darkTee = isDarkShirt(template.color);
  const shirtSrc = side === 'back' && template.backImage ? template.backImage : template.image;
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={[
        st.wrap,
        {
          backgroundColor: dark ? C.surface : C.paperAlt,
          borderColor: dark ? C.lineDark : C.lineLight,
        },
      ]}
    >
      {W > 0 && <ShirtTemplate template={template} side={side} width={W} height={H} />}

      {designImage && rect && (
        <View
          pointerEvents="none"
          style={[
            st.designLayer,
            { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
            !darkTee ? st.blendMultiply : null,
          ]}
        >
          <Image
            source={{ uri: designImage }}
            resizeMode="contain"
            style={[st.designImg, { opacity: darkTee ? 0.95 : 0.93 }]}
          />
        </View>
      )}

      {designImage && rect && darkTee && W > 0 && shirtSrc && (
        <View
          pointerEvents="none"
          style={[
            st.clip,
            st.fabricSheen,
            { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
          ]}
        >
          <Image
            source={shirtSrc}
            resizeMode="cover"
            style={[st.overlayImg, { left: -rect.left, top: -rect.top, width: W, height: H }]}
          />
        </View>
      )}

      {showArea && W > 0 && (
        <View pointerEvents="none" style={[st.area, { left: box.left, top: box.top, width: box.width, height: box.height }]} />
      )}
    </View>
  );
}

// Daftar sisi yang didesain pada sebuah pesanan.
// Pesanan baru menyimpan `designs` (depan dan/atau belakang); pesanan lama hanya punya satu sisi.
export function getOrderSideDesigns(order: Order): { side: DesignSide; design: OrderSideDesign }[] {
  const sides: DesignSide[] = ['front', 'back'];
  if (order.designs) {
    return sides
      .filter((side) => !!order.designs?.[side])
      .map((side) => ({ side, design: order.designs![side]! }));
  }
  return [
    {
      side: order.designSide ?? 'front',
      design: {
        designImage: order.designImage,
        x: order.mockupData.x,
        y: order.mockupData.y,
        scale: order.mockupData.scale,
        designWidth: order.mockupData.designWidth,
        designHeight: order.mockupData.designHeight,
      },
    },
  ];
}

// Satu mockup untuk thumbnail daftar pesanan (sisi depan jika ada, kalau tidak sisi belakang).
export function OrderMockup({ order, dark }: { order: Order; dark?: boolean }) {
  const m = order.mockupData;
  const template = getTemplate(m.templateId);
  const first = getOrderSideDesigns(order)[0];
  if (!template || !first) return null;
  const d = first.design;
  return (
    <MockupViewer
      template={template}
      designImage={d.designImage}
      designSize={{ w: d.designWidth, h: d.designHeight }}
      position={{ x: d.x, y: d.y }}
      scale={d.scale}
      size={order.size}
      side={first.side}
      dark={dark}
    />
  );
}

// Semua mockup sisi yang didesain (depan &/atau belakang) dengan label — untuk halaman sukses & detail.
export function OrderMockupList({ order, dark }: { order: Order; dark?: boolean }) {
  const m = order.mockupData;
  const template = getTemplate(m.templateId);
  const sides = getOrderSideDesigns(order);
  if (!template) return null;
  return (
    <View style={st.list}>
      {sides.map(({ side, design: d }, i) => (
        <View key={side}>
          <Text style={[st.sideLabel, dark && st.sideLabelDark]}>
            {(side === 'back' ? 'Belakang' : 'Depan').toUpperCase()}
          </Text>
          <MockupViewer
            template={template}
            designImage={d.designImage}
            designSize={{ w: d.designWidth, h: d.designHeight }}
            position={{ x: d.x, y: d.y }}
            scale={d.scale}
            size={order.size}
            side={side}
            dark={dark}
          />
          {i < sides.length - 1 && <View style={st.gap} />}
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: {
    width: '100%',
    aspectRatio: 1 / ASPECT,
    borderRadius: R.media,
    borderWidth: 1,
    overflow: 'hidden',
  },
  designLayer: { position: 'absolute' },
  blendMultiply: { mixBlendMode: 'multiply' },
  designImg: { width: '100%', height: '100%' },
  clip: { position: 'absolute', overflow: 'hidden' },
  fabricSheen: { mixBlendMode: 'screen', opacity: 0.22 },
  overlayImg: { position: 'absolute' },
  area: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(213,31,43,0.65)',
    borderStyle: 'dashed',
  },
  list: { width: '100%' },
  sideLabel: {
    fontFamily: F.mono,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: C.muted,
    marginBottom: 8,
  },
  sideLabelDark: { color: C.mutedDark },
  gap: { height: 20 },
});
