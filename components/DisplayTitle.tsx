import React from 'react';
import { Text, TextStyle } from 'react-native';
import { C, s } from '@/utils/theme';

type Size = 'xl' | 'l' | 'm';

export default function DisplayTitle({
  children,
  size = 'l',
  italic,
  dark,
  style,
}: {
  children: React.ReactNode;
  size?: Size;
  italic?: boolean;
  dark?: boolean;
  style?: TextStyle;
}) {
  const base = size === 'xl' ? s.displayXL : size === 'm' ? s.displayM : s.displayL;
  return (
    <Text style={[base, italic && s.displayItalic, dark && { color: C.paper }, style]}>
      {children}
    </Text>
  );
}
