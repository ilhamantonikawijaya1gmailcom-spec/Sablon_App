import { useFocusEffect } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import React, { useCallback, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { C, R } from '@/utils/theme';

const VIDEO = require('../assets/video/tshirt-color-showcase.mp4');
const POSTER = require('../assets/images/tshirt-color-showcase-poster.png');

type Player = ReturnType<typeof useVideoPlayer>;

// Di web, play() mengembalikan Promise yang bisa ditolak (mis. "play() interrupted by pause()")
// saat layar langsung berpindah; tangkap agar tidak menjadi error tak tertangani.
const safePlay = (p: Player) => {
  try {
    const res = p.play() as unknown;
    if (res && typeof (res as Promise<void>).catch === 'function') {
      (res as Promise<void>).catch(() => {});
    }
  } catch {
    // abaikan
  }
};

export default function VideoHero() {
  const [posterOpacity] = useState(() => new Animated.Value(1));
  // onLayout: poster diberi ukuran angka eksplisit (bukan absoluteFill) agar tidak ter-zoom di Fabric.
  const [w, setW] = useState(0);

  const player = useVideoPlayer(VIDEO, (p) => {
    p.loop = true;
    p.muted = true;
    safePlay(p);
  });

  useFocusEffect(
    useCallback(() => {
      safePlay(player);
      return () => {
        player.pause();
      };
    }, [player]),
  );

  const onFirstFrameRender = useCallback(() => {
    Animated.timing(posterOpacity, {
      toValue: 0,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [posterOpacity]);

  return (
    <View
      style={st.wrap}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Showcase warna kaos sablon"
    >
      {w > 0 && (
        <>
          <Animated.Image
            source={POSTER}
            style={[{ position: 'absolute', left: 0, top: 0, width: w, height: (w * 9) / 16 }, { opacity: posterOpacity }]}
            resizeMode="contain"
          />
          {/* Di web, VideoView tanpa ukuran angka dirender seukuran video asli (1920×1080) dan terpotong. */}
          <VideoView
            player={player}
            style={{ position: 'absolute', left: 0, top: 0, width: w, height: (w * 9) / 16 }}
            contentFit="contain"
            nativeControls={false}
            allowsPictureInPicture={false}
            fullscreenOptions={{ enable: false }}
            onFirstFrameRender={onFirstFrameRender}
          />
        </>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: C.paper,
    borderRadius: R.media,
    overflow: 'hidden',
  },
});
