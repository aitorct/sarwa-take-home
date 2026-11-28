// Motion tokens from docs/design/motion.md, section 2. iOS springs use a duration and a damping
// ratio, like SwiftUI. Android springs use Material 3's stiffness and damping with mass 1, because
// Reanimated defaults to mass 4. Both platforms' values are kept here, and each device uses its own.
import { Platform } from 'react-native';
import {
  Easing,
  ReduceMotion,
  type EasingFunction,
  type EasingFunctionFactory,
  type WithSpringConfig,
  type WithTimingConfig,
} from 'react-native-reanimated';

type PlatformName = 'ios' | 'android';
const PLATFORM: PlatformName = Platform.OS === 'android' ? 'android' : 'ios';

export const duration = {
  /** The star's press-in. */
  press: 100,
  /** Label, glyph, tone and arrow swaps; star fades; a scrub's start and end; capsule content swaps. */
  fast: 150,
  /** Skeleton to content, the loading dim, a Watchlist row sliding out, the capsule leaving. */
  standard: 200,
  /** The range morph. */
  morph: 350,
  /** One loop of the connecting and reconnecting dot. */
  pulseReconnect: 1200,
  /** One skeleton sweep. */
  shimmer: 1300,
} as const;

export const delay = {
  /** Before a slow load shows: dimming the old line, the new period in the header, the shimmer. */
  dimLoading: 300,
  /** Before the row's watched star pops in or out, so it lands as the row settles. */
  starPop: 120,
  /** Hold before scrubbing starts. */
  scrubHold: 150,
  /** How long "Live" shows. */
  liveConfirm: 1500,
  /** How long "Couldn't refresh" shows. */
  refreshNotice: 3000,
  /** The shortest time a connection state stays in the capsule. */
  capsuleMinDwell: 1000,
  /** How long a stock keeps a Biggest moves tile before another can take it. */
  leaderHold: 5000,
} as const;

export const interval = {
  /** The shortest time between two scrub haptics. */
  hapticMin: 80,
} as const;

export type EasingName = 'out' | 'move' | 'fade' | 'pulse' | 'linear';

export const EASINGS: Record<
  PlatformName,
  Record<EasingName, EasingFunction | EasingFunctionFactory>
> = {
  ios: {
    out: Easing.bezier(0.23, 1, 0.32, 1),
    move: Easing.bezier(0.2, 0, 0, 1),
    fade: Easing.linear,
    pulse: Easing.bezier(0.37, 0, 0.63, 1),
    linear: Easing.linear,
  },
  android: {
    // Material's emphasized decelerate.
    out: Easing.bezier(0.05, 0.7, 0.1, 1),
    // Material's standard curve, the same on both platforms for the range morph.
    move: Easing.bezier(0.2, 0, 0, 1),
    fade: Easing.linear,
    pulse: Easing.bezier(0.37, 0, 0.63, 1),
    linear: Easing.linear,
  },
};

export type SpringName = 'pop' | 'settle' | 'swipeReturn' | 'digit' | 'capsule';

// Reanimated types a spring as either duration-based or physics-based, never both.
type SpringToken = WithSpringConfig;

export const SPRINGS: Record<PlatformName, Record<SpringName, SpringToken>> = {
  ios: {
    /** The stars' scale, with a small overshoot. */
    pop: { duration: 350, dampingRatio: 0.55 },
    /** Unstarring; a canceled press returning to 1. */
    settle: { duration: 300, dampingRatio: 1 },
    /** A swiped row returning home, never passing its resting position. */
    swipeReturn: { duration: 300, dampingRatio: 1, overshootClamping: true },
    /** Rolling digits, which never overshoot. */
    digit: { duration: 250, dampingRatio: 1, overshootClamping: true },
    /** The capsule entering. */
    capsule: { duration: 400, dampingRatio: 0.85 },
  },
  android: {
    // Material 3 Expressive's fast spatial spring: a damping ratio of 0.6.
    pop: { stiffness: 800, damping: 34, mass: 1 },
    // Material's fast spatial spring.
    settle: { stiffness: 1400, damping: 67, mass: 1 },
    swipeReturn: { stiffness: 1400, damping: 67, mass: 1, overshootClamping: true },
    digit: { stiffness: 1400, damping: 75, mass: 1, overshootClamping: true },
    // Material's default spatial spring.
    capsule: { stiffness: 700, damping: 48, mass: 1 },
  },
};

// Every config passes reduceMotion explicitly. Features pick the reduced-motion fallback
// themselves, from useMotionPreference(), so Reanimated must never jump to the end on its own,
// which would turn the fallback fades into instant changes. motion.md, section 5, explains it.

/** This platform's curve for a token. */
export function easing(name: EasingName): EasingFunction | EasingFunctionFactory {
  return EASINGS[PLATFORM][name];
}

/** This platform's values for a spring token, for builders such as layout transitions. */
export function springToken(name: SpringName): WithSpringConfig {
  return SPRINGS[PLATFORM][name];
}

/** A spring token for this platform, ready for withSpring. */
export function spring(name: SpringName): WithSpringConfig {
  return { ...SPRINGS[PLATFORM][name], reduceMotion: ReduceMotion.Never };
}

/** A duration with a curve for this platform, ready for withTiming. */
export function timing(durationMs: number, easing: EasingName): WithTimingConfig {
  return {
    duration: durationMs,
    easing: EASINGS[PLATFORM][easing],
    reduceMotion: ReduceMotion.Never,
  };
}
