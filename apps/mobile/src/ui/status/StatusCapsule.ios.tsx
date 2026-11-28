// iOS: a Liquid Glass capsule, about 40 points tall on one line, floating 8 points above the tab
// bar. With no Liquid Glass, or with Reduce Transparency on, it shows the solid `surface-elevated`
// fallback.
//
// - Entering and leaving: the glass and its content fade as one, through a wrapper's opacity, as
//   Expo's opacity workaround for glass describes (iOS 26.1 and later). The glass mounts clear and
//   takes its style once the capsule starts rising; fading only the content would leave the text
//   floating once UIKit has already dissolved the glass.
// - Swaps: an invisible copy of the content measures each message, and the capsule's width and
//   height move to it over `duration.fast`. The content takes its new size at once, centered, and
//   a layer of its own clips it while the capsule resizes, so the glass itself is never clipped and
//   keeps its edge.
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { duration, timing } from '@/ui/motion';

import { CapsuleBody } from './CapsuleBody';
import { useReduceTransparency } from './reduceTransparency';
import type { StatusCapsuleProps } from './StatusCapsule.types';
import { useCapsuleMotion } from './useCapsuleMotion';

// `wifi.slash` at 18 points stands about 13 points tall, as on the `status-capsule` card.
const GLYPH_SIZE = 18;
// The capitals' center sits about a quarter point above the line box's, measured on device.
const MARK_OFFSET = { dot: -0.25, glyph: -0.25 };
// Built once on the JavaScript thread; the worklets capture the config itself.
const RESIZE = timing(duration.fast, 'out');

type Size = { width: number; height: number };

/**
 * The capsule's size: set at once for its first message, then moving to each new one's measured
 * size. It moves under reduced motion too, as motion.md, section 4.9, keeps it: a size change moves
 * nothing across the screen.
 */
function useCapsuleSize(showing: boolean) {
  const [target, setTarget] = useState<Size>();
  const width = useSharedValue(0);
  const height = useSharedValue(0);
  // A capsule that left starts its next showing at its new size.
  if (!showing && target !== undefined) setTarget(undefined);

  const onMeasure = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout;
    if (target === undefined) {
      width.set(next.width);
      height.set(next.height);
    } else {
      width.set(withTiming(next.width, RESIZE));
      height.set(withTiming(next.height, RESIZE));
    }
    setTarget({ width: next.width, height: next.height });
  };
  const style = useAnimatedStyle(() => ({ width: width.get(), height: height.get() }));
  return { target, onMeasure, style };
}

export function StatusCapsule({ content, onInsetChange }: StatusCapsuleProps) {
  const { theme, rt } = useUnistyles();
  const transparencyReduced = useReduceTransparency();
  // How many lines the text takes, for the padding.
  const [lines, setLines] = useState(1);
  const { shown, phase, onLayout, containerStyle, contentStyle } = useCapsuleMotion(
    content,
    onInsetChange,
  );
  const size = useCapsuleSize(shown !== undefined);
  if (!shown) return null;

  const glass = isLiquidGlassAvailable() && !transparencyReduced;
  const colors = {
    dot: theme.colors.textTertiary,
    glyph: theme.colors.textSecondary,
    live: theme.colors.accent,
  };
  const onMeasure = (event: LayoutChangeEvent) => {
    size.onMeasure(event);
    onLayout(event);
  };

  return (
    <>
      {/* Never drawn or read: it measures the message's size for the capsule to move to. */}
      <View
        testID="capsule-layout"
        style={[styles.measure, styles.row(lines)]}
        onLayout={onMeasure}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <CapsuleBody
          content={shown}
          still
          textStyle={styles.text}
          colors={colors}
          glyphSize={GLYPH_SIZE}
          markOffset={MARK_OFFSET}
          onLines={setLines}
        />
      </View>
      <Animated.View
        style={[styles.capsule, size.style, containerStyle, contentStyle]}
        accessible
        accessibilityRole="text"
        accessibilityLabel={shown.spokenText}
        // It takes touches, so a tap on it never opens the row underneath.
        onStartShouldSetResponder={() => true}
      >
        {glass ? (
          <GlassView
            // Clear while it measures, at no opacity; glass once it starts rising.
            glassEffectStyle={phase === 'measuring' ? 'none' : 'regular'}
            colorScheme={rt.themeName === 'dark' ? 'dark' : 'light'}
            style={styles.fill}
          />
        ) : (
          <View style={[styles.fill, styles.solid]} />
        )}
        <View style={styles.clip}>
          <View style={[styles.row(lines), { width: size.target?.width }]}>
            <CapsuleBody
              content={shown}
              textStyle={styles.text}
              colors={colors}
              glyphSize={GLYPH_SIZE}
              markOffset={MARK_OFFSET}
            />
          </View>
        </View>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Laid out at its natural size in the slot, under the capsule, and never drawn.
  measure: { position: 'absolute', bottom: 0, opacity: 0 },
  capsule: { borderRadius: theme.radius.capsule, borderCurve: 'continuous' },
  // Expo shapes the glass from `borderRadius` through its corner configuration; it isn't clipped,
  // which would cut off its edge.
  fill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: theme.radius.capsule,
    borderCurve: 'continuous',
  },
  solid: { backgroundColor: theme.colors.surfaceElevated },
  // Clips the content, not the glass, while the capsule resizes; the content stays centered.
  clip: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: theme.radius.capsule,
    borderCurve: 'continuous',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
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
