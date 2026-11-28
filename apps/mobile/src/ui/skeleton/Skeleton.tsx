// Skeleton blocks and their shimmer, as plan 006, Decision 13, and docs/design/motion.md, section
// 4.8, describe. Blocks show on the first frame and hold still. One clock per screen moves a band
// about a third of the screen wide from beyond the start edge to beyond the end; each block clips
// a gradient child and shifts it by the band's position less its own, so the band reads as one
// sheen crossing every block, and each block keeps its outline. Each loop restarts with nothing
// lit.
//
// - The band runs only while the screen says so: once loading has lasted `delay.dimLoading`, while
//   a request is in flight and nothing is wrong with the connection, and while focused.
// - When it stops, it fades out over `duration.standard` and its clock stops; it re-enters from the
//   start edge when it runs again.
// - `frozen` holds it where it is, as during the fade into content.
// - Under reduced motion it never runs. In right-to-left layouts it flips.
import { createContext, use, useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { useWindowDimensions, View, type DimensionValue } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useLayoutDirection } from '@/ui/direction';
import { delay, duration, timing, useMotionPreference } from '@/ui/motion';

/** The band's width as a share of the screen. */
const BAND_SHARE = 1 / 3;

// Built once on the JavaScript thread; the worklets capture the configs themselves.
const SWEEP = {
  duration: duration.shimmer,
  easing: Easing.linear,
  reduceMotion: ReduceMotion.Never,
};
const FADE_OUT = timing(duration.standard, 'fade');

type Clock = {
  /** The band's progress across the screen, 0 at the start edge's far side, 1 past the end. */
  progress: SharedValue<number>;
  /** The band's opacity, faded out when the shimmer stops. */
  shown: SharedValue<number>;
};

const SkeletonClock = createContext<Clock | null>(null);

export type ShimmerState = 'running' | 'stopped' | 'frozen';

/** The screen's one shimmer clock. `state` says whether the band runs, stops or holds still. */
export function SkeletonProvider({
  state,
  showing = 0,
  children,
}: {
  state: ShimmerState;
  /**
   * Counts the times the skeletons have appeared while the provider stays mounted, as when they
   * return after Try again. Each new count restarts the wait before the band sweeps.
   */
  showing?: number;
  children: ReactNode;
}) {
  const reduced = useMotionPreference();
  const progress = useSharedValue(0);
  const shown = useSharedValue(0);
  // Loading starts when the skeletons show; the band waits `delay.dimLoading` from there. This
  // effect runs before the one below, so a showing and a new state in one commit share the clock.
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = Date.now();
  }, [showing]);
  const started = useRef(false);

  const run = state === 'running' && !reduced;
  useEffect(() => {
    if (state === 'frozen') {
      cancelAnimation(progress);
      return;
    }
    if (!run) {
      if (!started.current) return;
      shown.set(
        withTiming(0, FADE_OUT, (finished) => {
          if (finished) cancelAnimation(progress);
        }),
      );
      return;
    }
    started.current = true;
    const wait = Math.max(0, delay.dimLoading - (Date.now() - shownAt.current));
    cancelAnimation(progress);
    progress.set(0);
    shown.set(withDelay(wait, withTiming(1, { duration: 0, reduceMotion: ReduceMotion.Never })));
    progress.set(withDelay(wait, withRepeat(withTiming(1, SWEEP), -1, false)));
  }, [state, run, progress, shown, showing]);

  return <SkeletonClock value={{ progress, shown }}>{children}</SkeletonClock>;
}

export type SkeletonBand = {
  /** The band's start edge, in screen points, flipped in right-to-left layouts. */
  start: SharedValue<number>;
  /** The band's width, in points. */
  width: number;
  /** The band's opacity, faded out when the shimmer stops. */
  shown: SharedValue<number>;
};

/**
 * The screen's band, for a placeholder that draws its own sheen, such as the chart's Skia line; null
 * outside a provider, where nothing shimmers.
 */
export function useSkeletonBand(): SkeletonBand | null {
  const clock = use(SkeletonClock);
  const window = useWindowDimensions().width;
  const rtl = useLayoutDirection() === 'rtl';
  const band = window * BAND_SHARE;
  const start = useDerivedValue(() => {
    if (!clock) return -band;
    const travel = -band + clock.progress.get() * (window + band);
    return rtl ? window - travel - band : travel;
  });
  return clock ? { start, width: band, shown: clock.shown } : null;
}

/** A placeholder block in the `skeleton` color, swept by the screen's band. */
export function SkeletonBlock({
  width,
  height,
  radius,
  color,
}: {
  width: DimensionValue;
  height: DimensionValue;
  radius: number;
  /** The block's color, when it sits on a surface other than a card, such as `skeleton-elevated`. */
  color?: string;
}) {
  const clock = use(SkeletonClock);
  const { theme } = useUnistyles();
  const window = useWindowDimensions().width;
  const rtl = useLayoutDirection() === 'rtl';
  const ref = useRef<ComponentRef<typeof View>>(null);
  // The block's start edge on screen, measured once on layout.
  const x = useSharedValue(0);
  const band = window * BAND_SHARE;

  const bandStyle = useAnimatedStyle(() => {
    if (!clock) return { opacity: 0 };
    // The band's start edge, from fully before the screen to fully past it.
    const travel = -band + clock.progress.get() * (window + band);
    const position = rtl ? window - travel - band : travel;
    return {
      opacity: clock.shown.get(),
      transform: [{ translateX: position - x.get() }],
    };
  });

  const onLayout = () =>
    ref.current?.measureInWindow((left: number) => {
      x.set(left);
    });

  const highlight = theme.colors.skeletonHighlight;
  return (
    <View
      ref={ref}
      onLayout={onLayout}
      style={[styles.block(radius), { width, height }, color ? { backgroundColor: color } : null]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View
        testID="skeleton-band"
        style={[
          styles.band(band),
          {
            backgroundImage: `linear-gradient(to right, ${highlight}00, ${highlight}, ${highlight}00)`,
          },
          bandStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Laid out left to right inside, whatever the screen's direction: the band's position is worked
  // out in screen space, and the clock flips it for right-to-left layouts.
  block: (radius: number) => ({
    backgroundColor: theme.colors.skeleton,
    borderRadius: radius,
    overflow: 'hidden',
    direction: 'ltr',
  }),
  band: (width: number) => ({ position: 'absolute', top: 0, bottom: 0, start: 0, width }),
}));
