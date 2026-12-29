import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C, s } from '../utils/theme';
import Btn from './Btn';

export default function ErrorMessage({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={st.box}>
      <Text style={s.h2}>Gagal memuat data</Text>
      <Text style={[s.err, st.msg]}>{message}</Text>
      {onRetry && (
        <Btn title="Coba Lagi" onPress={onRetry} style={st.btn} />
      )}
    </View>
  );
}

const st = StyleSheet.create({
  box: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.lineLight,
    paddingVertical: 20,
    marginBottom: 16,
  },
  msg: { marginTop: 4 },
  btn: { marginTop: 16 },
});
