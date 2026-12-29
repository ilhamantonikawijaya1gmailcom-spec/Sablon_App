import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C, S, s } from '@/utils/theme';

export default function StepIndicator({
  step,
  total = 4,
  label,
  dark,
}: {
  step: number;
  total?: number;
  label?: string;
  dark?: boolean;
}) {
  const pct = Math.max(0, Math.min(1, step / total));
  return (
    <View style={st.wrap}>
      <View style={st.row}>
        <Text style={[s.label, dark && s.labelDark]}>
          ({String(step).padStart(2, '0')} / {String(total).padStart(2, '0')})
        </Text>
        {!!label && <Text style={[s.label, dark && s.labelDark]}>{label}</Text>}
      </View>
      <View style={[st.track, { backgroundColor: dark ? C.lineDark : C.lineLight }]}>
        <View style={[st.fill, { width: `${pct * 100}%`, backgroundColor: dark ? C.paper : C.ink }]} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { marginTop: S.sm, marginBottom: S.lg },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: S.sm },
  track: { height: 1, width: '100%' },
  fill: { height: 1 },
});
