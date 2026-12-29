import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { shirtColorLabel } from '../data/kaos';
import { Order } from '../types/order';
import { C, s } from '../utils/theme';
import { orderMapsUrl } from '../utils/whatsapp';
import { OrderMockup } from './MockupViewer';
import OrderStatus from './OrderStatus';

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });

export default function OrderCard({ order, onPress, children, showOwner }: {
  order: Order;
  onPress?: () => void;
  children?: React.ReactNode;
  showOwner?: boolean;
}) {
  const mapsUrl = orderMapsUrl(order);
  const openMaps = (e: { stopPropagation?: () => void }) => {
    e.stopPropagation?.();
    if (mapsUrl) Linking.openURL(mapsUrl).catch(() => {});
  };
  return (
    <Pressable onPress={onPress} style={s.card}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ width: 90 }}><OrderMockup order={order} /></View>
        <View style={{ flex: 1 }}>
          <Text style={[s.txt, { fontWeight: '800' }]}>{order.id}</Text>
          <Text style={s.txt}>{order.customerName}</Text>
          {showOwner && (
            <Text style={s.sub} numberOfLines={1}>{order.userEmail || 'Akun tidak tercatat'}</Text>
          )}
          <Text style={s.sub}>
            {order.shirtModel} · {shirtColorLabel(order.shirtColor)} · {order.size} · x{order.quantity}
          </Text>
          {!!order.address && (
            <Text style={s.sub} numberOfLines={2}>Alamat: {order.address}</Text>
          )}
          {!!mapsUrl && (
            <Pressable onPress={openMaps} hitSlop={6} accessibilityRole="link">
              <Text style={{ color: C.accent, fontSize: 13, fontWeight: '700', marginTop: 2 }}>
                Lihat Lokasi di Google Maps
              </Text>
              <Text style={[s.sub, { fontSize: 12 }]} numberOfLines={1}>
                {Number(order.latitude).toFixed(6)}, {Number(order.longitude).toFixed(6)}
              </Text>
            </Pressable>
          )}
          <Text style={[s.sub, { marginTop: 4, marginBottom: 6 }]}>{fmtDate(order.createdAt)}</Text>
          <OrderStatus status={order.status} />
        </View>
      </View>
      {children}
    </Pressable>
  );
}
