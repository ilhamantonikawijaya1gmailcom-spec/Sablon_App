import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { OrderStatus as S, STATUS_LABEL } from '../types/order';
import { C, F } from '../utils/theme';

const COLOR: Record<S, string> = {
  received: C.ink,
  design_checked: C.ink,
  printing: C.accent,
  completed: C.success,
};

export default function OrderStatus({ status }: { status: S }) {
  return (
    <View style={st.wrap} accessibilityLabel={`Status: ${STATUS_LABEL[status]}`}>
      <View style={[st.dot, { backgroundColor: COLOR[status] }]} />
      <Text style={[st.txt, { color: COLOR[status] }]}>{STATUS_LABEL[status].toUpperCase()}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  dot: { width: 5, height: 5, borderRadius: 3 },
  txt: {
    fontFamily: F.mono,
    fontSize: 10,
    letterSpacing: 1.1,
  },
});
