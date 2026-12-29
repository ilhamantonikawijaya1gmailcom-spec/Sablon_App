import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Order } from '../types/order';
import { C, F, S } from '../utils/theme';
import { OrderMockup } from './MockupViewer';
import OrderStatus from './OrderStatus';

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });

export default function OrderCard({ order, onPress, children }: { order: Order; onPress?: () => void; children?: React.ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [st.row, pressed && onPress ? { opacity: 0.7 } : null]}
      accessibilityRole={onPress ? 'button' : undefined}
    >
      <View style={st.inner}>
        <View style={st.thumb}>
          <OrderMockup order={order} />
        </View>
        <View style={st.body}>
          <Text style={st.id} numberOfLines={1}>{order.id}</Text>
          <Text style={st.name} numberOfLines={1}>{order.customerName}</Text>
          <Text style={st.meta} numberOfLines={1}>
            {order.shirtModel} · {order.size} · x{order.quantity}
          </Text>
          <Text style={st.date}>{fmtDate(order.createdAt)}</Text>
          <View style={st.status}>
            <OrderStatus status={order.status} />
          </View>
        </View>
      </View>
      {children ? <View style={st.children}>{children}</View> : null}
    </Pressable>
  );
}

const st = StyleSheet.create({
  row: {
    borderBottomWidth: 1,
    borderBottomColor: C.lineLight,
    paddingVertical: S.lg,
  },
  inner: { flexDirection: 'row', gap: S.md },
  thumb: { width: 68 },
  body: { flex: 1, minWidth: 0 },
  id: {
    fontFamily: F.mono,
    fontSize: 11,
    letterSpacing: 0.4,
    color: C.muted,
    marginBottom: 4,
  },
  name: { fontFamily: F.semibold, fontSize: 15, lineHeight: 20, color: C.ink, marginBottom: 4 },
  meta: { fontFamily: F.mono, fontSize: 11, lineHeight: 17, color: C.muted },
  date: { fontFamily: F.mono, fontSize: 10.5, lineHeight: 16, color: C.muted, marginBottom: 8 },
  status: { alignSelf: 'flex-start' },
  children: { marginTop: S.md },
});
