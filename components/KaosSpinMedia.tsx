import { useVideoPlayer, VideoView } from 'expo-video';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { KaosColor } from '@/data/kaos';

// Gambar diam selalu tampil; video 360° baru dibuat dan diputar saat kartu
// disorot atau diketuk (hanya satu video aktif pada satu waktu).
export default function KaosSpinMedia({ color, active }: { color: KaosColor; active: boolean }) {
  return (
    <View style={styles.fill}>
      <Image source={color.image} style={styles.fill} resizeMode="cover" />
      {active && <SpinVideo key={color.slug} source={color.video} />}
    </View>
  );
}

function SpinVideo({ source }: { source: number }) {
  // Tampilkan video setelah frame pertama siap agar tidak berkedip hitam.
  const [shown, setShown] = useState(false);
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
  });

  // Di web, play() di dalam setup berjalan sebelum <video> terpasang ke player sehingga diabaikan.
  // Efek komponen anak (VideoView) berjalan lebih dulu, jadi play() di sini sudah mengenai elemen video.
  useEffect(() => {
    player.play();
    return () => {
      player.pause();
    };
  }, [player]);

  return (
    <View pointerEvents="none" style={[styles.overlay, { opacity: shown ? 1 : 0 }]}>
      <VideoView
        player={player}
        style={styles.fill}
        nativeControls={false}
        contentFit="cover"
        surfaceType="textureView"
        onFirstFrameRender={() => {
          setShown(true);
          player.play();
        }}
        accessible={false}
      />
    </View>
  );
}

// Ukuran eksplisit (bukan StyleSheet.absoluteFill) karena di Android RN 0.88
// <Image> dengan absoluteFill dirender seukuran gambar asli (800 × 800) sehingga
// yang terlihat hanya sudut kiri atas gambar.
const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  overlay: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
});
