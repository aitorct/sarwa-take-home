// The capsule's motion, shared by both platforms, from docs/design/motion.md, section 4.9, and plan
// 006, Decision 12. `core/status` decides what shows and for how long; this only moves it.
//
// One progress drives both its position and its opacity, so they always move together: at 0 the
// capsule is 16 points low and clear, at 1 it's in place and opaque.
//
// - Entering: it mounts at 0, measures itself, reports its height plus 8 points, then the progress
//   springs to 1 with `spring.capsule`, so it fades in as it rises.
// - It reports again whenever its height changes, as when a swap wraps the text.
// - Leaving: the progress goes to 0 over `duration.standard` with `easing.move`, so it fades as it
//   drops and never stands still while fading. It keeps its last content; only a finished leave
//   reports 0 and drops the content.
// - A message that arrives mid-leave springs back from wherever the progress is.
// - Reduced motion: the progress runs over `duration.standard` with `easing.fade` and drives the
//   opacity only.
import { useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { duration, spring, timing, useMotionPreference } from '@/ui/motion';

import { CAPSULE_GAP, CAPSULE_TRAVEL, type CapsuleContent } from './StatusCapsule.types';

// Built once on the JavaScript thread; the worklets capture the configs themselves.
const RISE = spring('capsule');
const LEAVE = timing(duration.standard, 'move');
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
  const progress = useSharedValue(0);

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
    progress.set(reduced ? withTiming(1, FADE_REDUCED) : withSpring(1, RISE));
  }, [phase, height, reduced, progress, onInsetChange]);

  useEffect(() => {
    if (phase !== 'leaving') return;
    const left = () => {
      onInsetChange(0);
      setShown(undefined);
      setPhase('hidden');
      setHeight(undefined);
    };
    progress.set(
      withTiming(0, reduced ? FADE_REDUCED : LEAVE, (finished) => {
        if (finished) scheduleOnRN(left);
      }),
    );
  }, [phase, reduced, progress, onInsetChange]);

  const onLayout = (event: LayoutChangeEvent) => {
    const measured = event.nativeEvent.layout.height;
    setHeight(measured);
    if (phase === 'measuring') setPhase('shown');
  };

  // Reanimated follows the captured `reduced` itself on native, so no dependencies.
  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: reduced ? 0 : (1 - progress.get()) * CAPSULE_TRAVEL }],
  }));
  // The spring may pass 1 by a hair; opacity stops at 1.
  const contentStyle = useAnimatedStyle(() => ({ opacity: Math.min(progress.get(), 1) }));

  return { shown, phase, onLayout, containerStyle, contentStyle };
}
