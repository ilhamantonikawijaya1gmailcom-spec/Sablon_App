import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { C, S, s } from '@/utils/theme';
import DisplayTitle from './DisplayTitle';
import EyebrowLabel from './EyebrowLabel';

type Props = {
  number?: string;
  label?: string;
  title?: string;
  subtitle?: string;
  dark?: boolean;
  children?: React.ReactNode;
  style?: ViewStyle;
};

export default function Section({ number, label, title, subtitle, dark, children, style }: Props) {
  const hasHead = !!number || !!label || !!title || !!subtitle;
  return (
    <View style={[st.wrap, style]}>
      {hasHead && (
        <View style={st.head}>
          {!!number || !!label ? (
            <EyebrowLabel dark={dark} style={st.eyebrow}>
              {[number ? `(${number})` : '', label ?? ''].filter(Boolean).join(' — ')}
            </EyebrowLabel>
          ) : null}
          {!!title && (
            <DisplayTitle size="m" dark={dark}>
              {title}
            </DisplayTitle>
          )}
          {!!subtitle && (
            <Text style={[s.body, dark && { color: C.mutedDark }, st.subtitle]}>{subtitle}</Text>
          )}
        </View>
      )}
      {children}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { marginTop: S.xxxl },
  head: { marginBottom: S.lg },
  eyebrow: { marginBottom: S.sm },
  subtitle: { marginTop: S.sm },
});
