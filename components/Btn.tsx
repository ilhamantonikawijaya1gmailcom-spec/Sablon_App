import React from 'react';
import { Pressable, StyleSheet, Text, TextStyle, ViewStyle } from 'react-native';
import { C, F, R } from '../utils/theme';

type Props = {
  title: string;
  onPress?: () => void;
  ghost?: boolean;
  disabled?: boolean;
  small?: boolean;
  pill?: boolean;
  tone?: 'light' | 'dark';
  style?: ViewStyle;
  textStyle?: TextStyle;
};

export default function Btn({
  title,
  onPress,
  ghost,
  disabled,
  small,
  pill,
  tone = 'light',
  style,
  textStyle,
}: Props) {
  const dark = tone === 'dark';
  const bg = ghost ? 'transparent' : dark ? C.paper : C.ink;
  const fg = ghost ? (dark ? C.paper : C.ink) : dark ? C.ink : C.paper;
  const border = ghost ? (dark ? C.lineDark : C.ink) : bg;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityLabel={title}
      style={({ pressed }) => [
        st.base,
        {
          backgroundColor: bg,
          borderColor: border,
          borderRadius: pill ? R.pill : R.control,
          minHeight: small ? 40 : 52,
          paddingVertical: small ? 8 : 14,
          paddingHorizontal: small ? 14 : 20,
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <Text
        style={[
          st.txt,
          { color: fg, fontSize: small ? 12 : 15 },
          textStyle,
        ]}
        numberOfLines={1}
      >
        {title}
      </Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  base: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txt: {
    fontFamily: F.semibold,
    letterSpacing: 0.1,
  },
});
