// The capsule's mark: a gray dot that pulses while connecting or reconnecting and holds still for
// a failed refresh, the Wi-Fi-slash glyph while offline or unreachable, or the accent dot for
// "Live". Never red or green. The dot pulses from 1 to 0.35 and back over
// `duration.pulseReconnect`, and holds still under reduced motion.
//
// Both marks grow with the text, up to its 1.5 cap. The dot is 8 points, as on the
// `status-capsule` card. The glyph's size comes from each shell, since `wifi.slash` draws smaller
// than Material's `wifi_off` at the same size: each then stands about 13 points tall beside the
// 13-point text, as on the card.
//
// Each mark centers on the text's capitals, as on the card, rather than on its line box, whose
// center sits a little below them. The offsets that do it are measured on device and differ by
// platform and mark; they grow with the text.
import { useEffect } from 'react';
import { useWindowDimensions, View, type ColorValue } from 'react-native';
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import { Icon, iconScale } from '@/ui/icons';
import { duration, easing, useMotionPreference } from '@/ui/motion';

import type { CapsuleMark as Mark } from './StatusCapsule.types';

const PULSE = {
  duration: duration.pulseReconnect / 2,
  easing: easing('pulse') as never,
  reduceMotion: ReduceMotion.Never,
};
const DOT = 8;
/** The dot's box, so a dot and the glyph take about the same room before the text. */
const DOT_BOX = 14;
/** The text's own cap, which the marks follow. */
const MAX_SCALE = 1.5;

/** How far the dot and the glyph move down, in points at 1x text; negative moves them up. */
export type MarkOffset = { dot: number; glyph: number };

export function CapsuleMark({
  mark,
  glyphSize,
  offset,
  still = false,
  dotColor,
  glyphColor,
  liveColor,
}: {
  mark: Mark;
  glyphSize: number;
  offset: MarkOffset;
  /** Never pulses, as in the copy the iOS capsule measures. */
  still?: boolean;
  dotColor: ColorValue;
  glyphColor: ColorValue;
  liveColor: ColorValue;
}) {
  const reduced = useMotionPreference();
  const scale = iconScale(useWindowDimensions().fontScale, MAX_SCALE);
  const opacity = useSharedValue(1);
  const pulses = mark === 'pulse' && !reduced && !still;

  useEffect(() => {
    if (!pulses) {
      cancelAnimation(opacity);
      opacity.set(1);
      return;
    }
    opacity.set(withRepeat(withTiming(0.35, PULSE), -1, true));
    return () => cancelAnimation(opacity);
  }, [pulses, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  if (mark === 'offline') {
    return (
      <View testID="capsule-mark-offline" style={styles.offset(offset.glyph * scale)}>
        <Icon name="offline" size={glyphSize} color={glyphColor} maxScale={MAX_SCALE} />
      </View>
    );
  }
  return (
    <View
      testID={`capsule-mark-${mark}`}
      style={[styles.box(scale), styles.offset(offset.dot * scale)]}
    >
      <Animated.View
        testID="capsule-dot"
        style={[styles.dot(mark === 'live' ? liveColor : dotColor, scale), style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  offset: (y: number) => ({ transform: [{ translateY: y }] }),
  box: (scale: number) => ({
    width: DOT_BOX * scale,
    height: DOT_BOX * scale,
    alignItems: 'center',
    justifyContent: 'center',
  }),
  dot: (color: ColorValue, scale: number) => ({
    width: DOT * scale,
    height: DOT * scale,
    borderRadius: (DOT * scale) / 2,
    backgroundColor: color,
  }),
});
