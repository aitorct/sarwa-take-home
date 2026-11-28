// A leaving row's slot closing, as plan 008, Decision 3, and docs/design/motion.md, section 4.11,
// describe. The row's slide starts it on the UI thread; `duration.fast` later, once the action's
// content has faded, the slot's height animates from its laid-out height to 0, clipping the accent
// band from its bottom edge. The rows below and the card's edge sit in the same layout, so they
// follow in the same frames, and the spacer after the card grows by what the slot loses (closing.ts).
// The only row has nothing below it to close the gap, so the card and its caption fade instead.
// Only the end goes back to JavaScript, to unmount the row, which then changes nothing on screen.
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import Animated, {
  ReduceMotion,
  useAnimatedRef,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { createLogger } from '@/core/logging';
import { FrozenWatched } from '@/features/watchlist';
import { SwipeExitProvider, type SwipeExit } from '@/ui/gestures';
import { duration, timing, useMotionPreference } from '@/ui/motion';

import { acquire, finish, type Closing } from './closing';
import { measureSlot } from './measureSlot';

// Built once on the JavaScript thread; the worklets capture the configs themselves.
const CLOSE = timing(duration.standard, 'move');
const FADE = timing(duration.standard, 'fade');

const log = createLogger('watchlist');
const warnNoSlot = () => log.warn('A leaving row had no slot to close, so it went at once');

export const ClosingContext = createContext<Closing | null>(null);

export function Collapse({
  leaving,
  alone,
  onClosed,
  children,
}: {
  /** The row is leaving: it takes no touches and keeps its look. */
  leaving: boolean;
  /** The only row that stays, so its removal fades the card rather than closing a slot. */
  alone: boolean;
  /** Called once the slot has closed, or the card has faded. */
  onClosed: () => void;
  children: ReactNode;
}) {
  const closing = use(ClosingContext);
  const reduced = useMotionPreference();
  const ref = useAnimatedRef<Animated.View>();
  // The channel carrying this slot while it closes, and whether it has closed.
  const channel = useSharedValue(-1);
  const closed = useSharedValue(false);
  const started = useSharedValue(false);
  const isAlone = useSharedValue(alone);
  useEffect(() => isAlone.set(alone), [alone, isAlone]);

  // The latest onClosed, read once the slot has closed, so the context's value stays the same.
  const onClosedRef = useRef(onClosed);
  useLayoutEffect(() => {
    onClosedRef.current = onClosed;
  });
  const done = useCallback(() => onClosedRef.current(), []);
  const exit = useMemo<SwipeExit>(
    () => ({
      start: () => {
        'worklet';
        if (started.get() || !closing) return;
        started.set(true);
        if (isAlone.get()) {
          // Under reduced motion the screen swaps the card for the empty state in the commit that
          // drops the row, so the card stays until then and no frame shows neither.
          if (reduced) {
            scheduleOnRN(done);
            return;
          }
          closing.card.set(
            withDelay(
              duration.fast,
              withTiming(0, FADE, (finished) => {
                if (finished) scheduleOnRN(done);
              }),
              ReduceMotion.Never,
            ),
          );
          return;
        }
        const slot = channelFor(closing, ref);
        if (!slot) {
          // No channel free or no layout to measure: the row goes at once, which is a jump.
          scheduleOnRN(warnNoSlot);
          scheduleOnRN(done);
          return;
        }
        channel.set(slot.channel);
        const end = () => {
          'worklet';
          closed.set(true);
          finish(closing, slot.channel);
          scheduleOnRN(done);
        };
        // Under reduced motion the slot closes in this frame.
        if (reduced) {
          slot.progress.set(1);
          end();
          return;
        }
        slot.progress.set(
          withDelay(
            duration.fast,
            withTiming(1, CLOSE, (finished) => {
              if (finished) end();
            }),
            ReduceMotion.Never,
          ),
        );
      },
    }),
    [closing, channel, closed, started, isAlone, ref, reduced, done],
  );

  // Until it starts closing, the slot takes its content's height; then the channel's.
  const style = useAnimatedStyle(() => {
    if (closed.get()) return { height: 0, overflow: 'hidden' };
    const slot = channel.get();
    if (slot < 0 || !closing) return {};
    const height = closing.height[slot]?.get() ?? 0;
    const progress = closing.progress[slot]?.get() ?? 0;
    return { height: height * (1 - progress), overflow: 'hidden' };
  });

  return (
    <SwipeExitProvider value={exit}>
      <FrozenWatched frozen={leaving}>
        <Animated.View ref={ref} style={style} pointerEvents={leaving ? 'none' : undefined}>
          {children}
        </Animated.View>
      </FrozenWatched>
    </SwipeExitProvider>
  );
}

/** Takes a channel for this slot and records its laid-out height, measured on the UI thread. */
function channelFor(closing: Closing, ref: ReturnType<typeof useAnimatedRef<Animated.View>>) {
  'worklet';
  const measured = measureSlot(ref);
  if (measured === null) return null;
  const channel = acquire(closing);
  if (channel < 0) return null;
  const height = closing.height[channel];
  const progress = closing.progress[channel];
  if (!height || !progress) return null;
  height.set(measured);
  progress.set(0);
  return { channel, progress };
}
