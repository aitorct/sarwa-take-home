// The capsule's motion, shared by both platforms, from docs/design/motion.md, section 4.9, and plan
// 006, Decision 12. `core/status` decides what shows and for how long; this only moves it.
//
// - Entering: it mounts 16 points low with its content clear, measures itself, reports its height
//   plus 8 points, then rises with `spring.capsule` as its content fades in over `duration.fast`.
// - It reports again whenever its height changes, as when a swap wraps the text.
// - Leaving: it drops 16 points over `duration.standard` with `easing.out` while fading with
//   `easing.fade`, keeping its last content. Only a finished leave reports 0 and drops the content.
// - A message that arrives mid-leave re-enters from where the capsule is, with the entering tokens.
// - Reduced motion: it only fades, over `duration.standard`.
import { useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { duration, spring, timing, useMotionPreference } from '@/ui/motion';

import { CAPSULE_GAP, CAPSULE_TRAVEL, type CapsuleContent } from './StatusCapsule.types';

// Built once on the JavaScript thread; the worklets capture the configs themselves.
const RISE = spring('capsule');
const FADE_IN = timing(duration.fast, 'out');
const DROP = timing(duration.standard, 'out');
const FADE_OUT = timing(duration.standard, 'fade');
const FADE_REDUCED = timing(duration.standard, 'fade');

/** Where the capsule is in its life: hidden, waiting for its first measure, shown, or leaving. */
export type CapsulePhase = 'hidden' | 'measuring' | 'shown' | 'leaving';

export function useCapsuleMotion(
  content: CapsuleContent | undefined,
  onInsetChange: (height: number) => void,
) {
  const reduced = useMotionPreference();
  const [shown, setShown] = useState<CapsuleContent | undefined>(undefined);
  const [phase, setPhase] = useState<CapsulePhase>('hidden');
  const [height, setHeight] = useState<number>();
  const travel = useSharedValue(CAPSULE_TRAVEL);
  const opacity = useSharedValue(0);

  // What to draw follows the message while there is one, and stays through the leave.
  if (content && (shown?.key !== content.key || shown.text !== content.text)) {
    setShown(content);
  }
  if (content && (phase === 'hidden' || phase === 'leaving')) {
    setPhase(phase === 'hidden' ? 'measuring' : 'shown');
  } else if (!content && (phase === 'measuring' || phase === 'shown')) {
    setPhase('leaving');
  }

  // Rises once measured, or at once when a message returns mid-leave, from where it is, and reports
  // its height, again whenever that changes, as when a swap wraps the text.
  const rose = useRef(false);
  useEffect(() => {
    if (phase !== 'shown') {
      rose.current = false;
      return;
    }
    if (height === undefined) return;
    onInsetChange(height + CAPSULE_GAP);
    if (rose.current) return;
    rose.current = true;
    if (reduced) {
      travel.set(0);
      opacity.set(withTiming(1, FADE_REDUCED));
      return;
    }
    travel.set(withSpring(0, RISE));
    opacity.set(withTiming(1, FADE_IN));
  }, [phase, height, reduced, travel, opacity, onInsetChange]);

  useEffect(() => {
    if (phase !== 'leaving') return;
    const left = () => {
      onInsetChange(0);
      setShown(undefined);
      setPhase('hidden');
      setHeight(undefined);
    };
    cancelAnimation(travel);
    if (!reduced) travel.set(withTiming(CAPSULE_TRAVEL, DROP));
    opacity.set(
      withTiming(0, reduced ? FADE_REDUCED : FADE_OUT, (finished) => {
        if (finished) scheduleOnRN(left);
      }),
    );
  }, [phase, reduced, travel, opacity, onInsetChange]);

  const onLayout = (event: LayoutChangeEvent) => {
    const measured = event.nativeEvent.layout.height;
    setHeight(measured);
    if (phase === 'measuring') setPhase('shown');
  };

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: travel.get() }],
  }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return { shown, phase, onLayout, containerStyle, contentStyle };
}
