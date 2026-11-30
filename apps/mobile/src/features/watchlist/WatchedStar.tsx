// The small filled star after a watched stock's symbol; an unwatched stock shows nothing, so rows
// carry no button for an occasional action, as plan 002, Decision 10, decides.
//
// Only the row where the user swiped or chose the menu action animates. Its star
// pops in from 0.4 with `spring.pop`, or shrinks to 0.4 and fades out before it unmounts, starting
// as the swipe settles or the native menu finishes closing. Other rows update immediately.
// With reduced motion the star only fades.
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  makeMutable,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type AnimationObject,
  type EntryAnimationsValues,
  type LayoutAnimation,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { Icon } from '@/ui/icons';
import { delay, duration, spring, timing, useMotionPreference } from '@/ui/motion';
import { STAR_SIZE } from '@/ui/theme';

import { useShowsWatched } from './frozen';
import { useRowStarDelay } from './rowStarMotion';

// A five-pointed star carries its weight below its box's center, so centering the boxes makes it
// look low beside the symbol. Raising it by half a point centers its body on the capitals.
const OPTICAL_LIFT = 0.5;
/** The scale the star pops in from and shrinks out to. */
export const STAR_SMALL = 0.4;

// Built once on the JavaScript thread; the worklets capture the configs themselves.
const POP = spring('pop');
const FADE = timing(duration.fast, 'out');

/**
 * The star enters from small and clear after the swipe or menu delay.
 * Under reduced motion it only fades in.
 */
export function starEntrance(reduced: boolean, delayMs: number = delay.starPop) {
  return (_values: EntryAnimationsValues): LayoutAnimation => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ scale: reduced ? 1 : STAR_SMALL }] },
      animations: {
        opacity: withDelay(delayMs, withTiming(1, FADE), ReduceMotion.Never),
        transform: [
          { scale: reduced ? 1 : withDelay(delayMs, withSpring(1, POP), ReduceMotion.Never) },
        ],
      },
    };
  };
}

// Reanimated springs run toward a target. Asking for a spring toward 0.4 would put the
// overshoot at the small end. Sample the existing entrance once on the UI thread,
// where Reanimated instantiates its native animation drivers, then seek it backward.
const SAMPLE_MS = 1000 / 120;
const entrance = makeMutable<{ scales: number[]; opacities: number[] } | null>(null);
const LINEAR = timing(0, 'linear');

function sampleEntrance() {
  'worklet';
  const cached = entrance.get();
  if (cached) return cached;
  const scale = withSpring(1, POP) as unknown as AnimationObject<number>;
  const opacity = withTiming(1, FADE) as unknown as AnimationObject<number>;
  scale.onStart(scale, STAR_SMALL, 0, null);
  opacity.onStart(opacity, 0, 0, null);
  const scales = [STAR_SMALL];
  const opacities = [0];
  // Both pop springs settle within a second. Bound the work if a future token changes.
  for (let frame = 1; frame <= 240; frame++) {
    const time = frame * SAMPLE_MS;
    const settled = scale.onFrame(scale, time);
    const opaque = opacity.onFrame(opacity, time);
    scales.push(Number(scale.current));
    opacities.push(Number(opacity.current));
    if (settled && opaque) break;
  }
  const samples = { scales, opacities };
  entrance.set(samples);
  return samples;
}

function atTime(samples: number[], ms: number) {
  'worklet';
  const position = Math.max(0, Math.min(ms / SAMPLE_MS, samples.length - 1));
  const index = Math.floor(position);
  const value = samples[index]!;
  return value + ((samples[index + 1] ?? value) - value) * (position - index);
}

/** Runs the entrance clock from its last frame to its first. Reduced motion reverses only the fade. */
function LeavingStar({
  maxScale,
  reduced,
  delayMs,
  onDone,
}: {
  maxScale?: number;
  reduced: boolean;
  delayMs: number;
  onDone: () => void;
}) {
  const { theme } = useUnistyles();
  const progress = useSharedValue(1);
  useEffect(() => {
    scheduleOnUI(() => {
      'worklet';
      const samples = sampleEntrance();
      const length = reduced ? duration.fast : (samples.scales.length - 1) * SAMPLE_MS;
      progress.set(
        withDelay(
          delayMs,
          withTiming(0, { ...LINEAR, duration: length }, (finished) => {
            if (finished) scheduleOnRN(onDone);
          }),
          ReduceMotion.Never,
        ),
      );
    });
    return () => cancelAnimation(progress);
  }, [progress, reduced, delayMs, onDone]);
  const style = useAnimatedStyle(() => {
    const samples = entrance.get();
    if (!samples) return { opacity: 1, transform: [{ scale: 1 }] };
    const length = reduced ? duration.fast : (samples.scales.length - 1) * SAMPLE_MS;
    const ms = progress.get() * length;
    return {
      opacity: atTime(samples.opacities, ms),
      transform: [{ scale: reduced ? 1 : atTime(samples.scales, ms) }],
    };
  });
  return (
    <Animated.View style={style} testID="leaving-star">
      <View style={styles.lift}>
        <Icon name="watched" size={STAR_SIZE} color={theme.colors.accent} maxScale={maxScale} />
      </View>
    </Animated.View>
  );
}

export function WatchedStar({ id, maxScale }: { id: string; maxScale?: number }) {
  const watched = useShowsWatched(id);
  const delayMs = useRowStarDelay(id);
  const reduced = useMotionPreference();
  const { theme } = useUnistyles();

  // The stock and state last rendered, and the swipe's exit while it plays, for this stock only.
  const [seen, setSeen] = useState({ id, watched });
  const [leaving, setLeaving] = useState<{ id: string; delayMs: number } | null>(null);
  const finishLeaving = useCallback(() => {
    setLeaving((current) => (current === leaving ? null : current));
  }, [leaving]);
  if (seen.id !== id || seen.watched !== watched) {
    setSeen({ id, watched });
    setLeaving(
      seen.id === id && seen.watched && !watched && delayMs !== undefined ? { id, delayMs } : null,
    );
  }

  if (!watched) {
    return leaving?.id === id ? (
      <LeavingStar
        delayMs={leaving.delayMs}
        maxScale={maxScale}
        reduced={reduced}
        onDone={finishLeaving}
      />
    ) : null;
  }
  // A star mounted by the originating action enters after its gesture-specific delay.
  return (
    <Animated.View
      entering={delayMs !== undefined ? starEntrance(reduced, delayMs) : undefined}
      testID="watched-star"
    >
      <View style={styles.lift}>
        <Icon name="watched" size={STAR_SIZE} color={theme.colors.accent} maxScale={maxScale} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  lift: { transform: [{ translateY: -OPTICAL_LIFT }] },
});
