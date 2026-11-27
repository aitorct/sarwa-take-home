// iOS: a Liquid Glass capsule, about 40 points tall on one line, floating 8 points above the tab
// bar. Only its content fades; the glass never carries opacity, since glass doesn't render below
// full opacity. The glass mounts clear and animates in as the capsule rises, and out as it leaves.
// With no Liquid Glass, or with Reduce Transparency on, it shows the solid `surface-elevated`
// fallback. Its width follows its content with a layout transition, kept under reduced motion so
// the width never clips the text.
import { GlassView, isLiquidGlassAvailable, type GlassEffectStyleConfig } from 'expo-glass-effect';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, {
  LinearTransition,
  ReduceMotion,
  type EasingFunction,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { duration, easing } from '@/ui/motion';

import { CapsuleBody } from './CapsuleBody';
import { useReduceTransparency } from './reduceTransparency';
import type { StatusCapsuleProps } from './StatusCapsule.types';
import { useCapsuleMotion } from './useCapsuleMotion';

const WIDTH = LinearTransition.duration(duration.fast)
  .easing(easing('out') as EasingFunction)
  .reduceMotion(ReduceMotion.Never);
// `wifi.slash` at 18 points stands about 13 points tall, as on the `status-capsule` card.
const GLYPH_SIZE = 18;
// The capitals' center sits about a quarter point above the line box's, measured on device.
const MARK_OFFSET = { dot: -0.25, glyph: -0.25 };
const GLASS_IN: GlassEffectStyleConfig = {
  style: 'regular',
  animate: true,
  animationDuration: 0.15,
};
const GLASS_OUT: GlassEffectStyleConfig = { style: 'none', animate: true, animationDuration: 0.2 };

export function StatusCapsule({ content, onInsetChange }: StatusCapsuleProps) {
  const { theme, rt } = useUnistyles();
  const transparencyReduced = useReduceTransparency();
  // How many lines the text takes, for the padding.
  const [lines, setLines] = useState(1);
  const { shown, phase, onLayout, containerStyle, contentStyle } = useCapsuleMotion(
    content,
    onInsetChange,
  );
  if (!shown) return null;

  const glass = isLiquidGlassAvailable() && !transparencyReduced;
  const body = (
    <Animated.View style={[styles.row(lines), contentStyle]}>
      <CapsuleBody
        content={shown}
        textStyle={styles.text}
        colors={{
          dot: theme.colors.textTertiary,
          glyph: theme.colors.textSecondary,
          live: theme.colors.accent,
        }}
        glyphSize={GLYPH_SIZE}
        markOffset={MARK_OFFSET}
        onLines={setLines}
      />
    </Animated.View>
  );

  return (
    <Animated.View
      style={containerStyle}
      layout={WIDTH}
      onLayout={onLayout}
      accessible
      accessibilityRole="text"
      accessibilityLabel={shown.spokenText}
      // It takes touches, so a tap on it never opens the row underneath.
      onStartShouldSetResponder={() => true}
    >
      {glass ? (
        <GlassView
          glassEffectStyle={phase === 'shown' ? GLASS_IN : phase === 'leaving' ? GLASS_OUT : 'none'}
          colorScheme={rt.themeName === 'dark' ? 'dark' : 'light'}
          style={styles.capsule}
        >
          {body}
        </GlassView>
      ) : (
        <View style={[styles.capsule, styles.solid]}>{body}</View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Expo shapes the glass from `borderRadius` through its corner configuration; clipping the view
  // as well would cut off the glass's own edge.
  capsule: { borderRadius: theme.radius.capsule, borderCurve: 'continuous' },
  solid: { backgroundColor: theme.colors.surfaceElevated },
  // About 40 points tall on one line; two lines in Spanish widen the padding to 20 points.
  row: (lines: number) => ({
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[2],
    minHeight: 40,
    paddingVertical: theme.space[2],
    paddingHorizontal: lines > 1 ? 20 : theme.space[4],
  }),
  text: { ...theme.typography.capsule, color: theme.colors.textPrimary, flexShrink: 1 },
}));
