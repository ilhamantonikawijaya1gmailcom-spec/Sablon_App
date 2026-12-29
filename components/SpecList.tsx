import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { C, F, s } from '@/utils/theme';

export function SpecRow({
  label,
  value,
  dark,
  last,
}: {
  label: string;
  value: React.ReactNode;
  dark?: boolean;
  last?: boolean;
}) {
  const isText = typeof value === 'string' || typeof value === 'number';
  return (
    <View style={[st.row, { borderBottomWidth: last ? 0 : 1, borderBottomColor: dark ? C.lineDark : C.lineLight }]}>
      <Text style={[s.label, dark && s.labelDark, st.key]}>{label}</Text>
      <View style={st.valWrap}>
        {isText ? (
          <Text style={[st.val, dark && { color: C.paper }]}>{value || '-'}</Text>
        ) : (
          value
        )}
      </View>
    </View>
  );
}

export default function SpecList({
  children,
  dark,
  style,
}: {
  children: React.ReactNode;
  dark?: boolean;
  style?: ViewStyle;
}) {
  return (
    <View style={[{ borderTopWidth: 1, borderTopColor: dark ? C.lineDark : C.lineLight }, style]}>
      {children}
    </View>
  );
}

const st = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 14,
    gap: 16,
  },
  key: { width: 96, marginTop: 2 },
  valWrap: { flex: 1 },
  val: {
    color: C.ink,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: F.body,
  },
});
