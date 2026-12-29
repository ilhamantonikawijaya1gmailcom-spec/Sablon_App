import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { OrderStatus, STATUS_FLOW, STATUS_LABEL } from '../types/order';
import { C, F } from '../utils/theme';

export default function StatusTimeline({ status, dark }: { status: OrderStatus; dark?: boolean }) {
  const cur = STATUS_FLOW.indexOf(status);
  const lineIdle = dark ? C.lineDark : C.lineLight;
  const ink = dark ? C.paper : C.ink;
  const muted = dark ? C.mutedDark : C.muted;
  return (
    <View style={st.wrap} accessibilityLabel={`Status pesanan: ${STATUS_LABEL[status]}`}>
      {STATUS_FLOW.map((step, i) => {
        const done = i < cur;
        const active = i === cur;
        const reached = i <= cur;
        return (
          <View key={step} style={st.row}>
            <View style={st.rail}>
              <View style={[st.dot, { backgroundColor: active ? C.accent : reached ? ink : 'transparent', borderColor: reached ? (active ? C.accent : ink) : lineIdle }]} />
              {i < STATUS_FLOW.length - 1 && (
                <View style={[st.line, { backgroundColor: done ? ink : lineIdle }]} />
              )}
            </View>
            <View style={st.labelWrap}>
              <Text style={[st.label, { color: reached ? ink : muted }, active && { fontFamily: F.semibold }]}>
                {STATUS_LABEL[step]}
              </Text>
              {active && <Text style={[st.hint, { color: muted }]}>STATUS SAAT INI</Text>}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  rail: { width: 16, alignItems: 'center' },
  dot: { width: 9, height: 9, borderRadius: 5, borderWidth: 1, marginTop: 5 },
  line: { width: 1, height: 28, marginVertical: 2 },
  labelWrap: { flex: 1, marginLeft: 10, paddingBottom: 22 },
  label: { fontFamily: F.body, fontSize: 15, lineHeight: 20 },
  hint: {
    fontFamily: F.mono,
    fontSize: 9,
    letterSpacing: 1.2,
    marginTop: 4,
  },
});
