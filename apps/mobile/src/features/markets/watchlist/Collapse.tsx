// A leaving row's slot closing, as plan 008, Decision 3, and docs/design/motion.md, section 4.11,
// describe. The row's slide starts it on the UI thread; `duration.fast` later, once the action's
// content has faded, the slot's height animates from its laid-out height to 0, clipping the accent
// from its bottom edge. The rows below and the card's edge sit in the same layout, so they follow
// in the same frames, with no handover between the animation and React. Only the end goes back to
// JavaScript, to unmount the row, which then changes nothing on screen.
import { useMemo, type ReactNode } from 'react';
import { type LayoutChangeEvent } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { SwipeExitProvider, type SwipeExit } from '@/ui/gestures';
import { duration, reducedMotion, timing } from '@/ui/motion';

// Built once on the JavaScript thread; the worklet captures the config itself.
const CLOSE = timing(duration.standard, 'move');

export function Collapse({
  leaving,
  onClosed,
  children,
}: {
  /** The row is leaving: it takes no more touches. */
  leaving: boolean;
  /** Called once the slot has closed. */
  onClosed: () => void;
  children: ReactNode;
}) {
  const height = useSharedValue(0);
  // 0 while open, 1 once closed.
  const progress = useSharedValue(0);
  const started = useSharedValue(false);

  const closed = () => onClosed();
  const exit = useMemo<SwipeExit>(
    () => ({
      // Under reduced motion the row goes in the commit that removes it, with no slot to close.
      start: () => {
        'worklet';
        if (started.get() || reducedMotion.get()) return;
        started.set(true);
        progress.set(
          withDelay(
            duration.fast,
            withTiming(1, CLOSE, (finished) => {
              if (finished) scheduleOnRN(closed);
            }),
            ReduceMotion.Never,
          ),
        );
      },
    }),
    // `closed` reads the latest onClosed when it runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [progress, started],
  );

  // The first frame with an explicit height equals the laid-out height, so nothing moves until
  // the slot starts closing.
  const style = useAnimatedStyle(() =>
    started.get() ? { height: height.get() * (1 - progress.get()), overflow: 'hidden' } : {},
  );
  const onLayout = (event: LayoutChangeEvent) => {
    if (!started.get()) height.set(event.nativeEvent.layout.height);
  };
  return (
    <SwipeExitProvider value={exit}>
      <Animated.View style={style} onLayout={onLayout} pointerEvents={leaving ? 'none' : undefined}>
        {children}
      </Animated.View>
    </SwipeExitProvider>
  );
}
