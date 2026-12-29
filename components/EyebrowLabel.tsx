import React from 'react';
import { Text, TextStyle } from 'react-native';
import { C, s } from '@/utils/theme';

export default function EyebrowLabel({
  children,
  dark,
  tone = 'muted',
  style,
}: {
  children: React.ReactNode;
  dark?: boolean;
  tone?: 'muted' | 'ink' | 'accent';
  style?: TextStyle;
}) {
  return (
    <Text style={[s.label, dark && s.labelDark, tone === 'ink' && { color: C.ink }, tone === 'accent' && { color: C.accent }, style]}>
      {children}
    </Text>
  );
}
