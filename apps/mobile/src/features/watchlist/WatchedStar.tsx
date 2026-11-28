// The small filled star after a watched stock's symbol; an unwatched stock shows nothing, so rows
// carry no button for an occasional action, as plan 002, Decision 10, decides.
//
// Only the row the user swiped animates, as docs/design/motion.md, section 4.3, asks: its star
// pops in from 0.4 with `spring.pop`, or shrinks to 0.4 and fades out before it unmounts, starting
// `delay.starPop` after the commit. Everywhere else, and on a recycled row, it switches at once.
// Under reduced motion the star only fades, after the same delay.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type EntryAnimationsValues,
  type LayoutAnimation,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/ui/icons';
import { delay, duration, spring, timing, useMotionPreference } from '@/ui/motion';
import { STAR_SIZE } from '@/ui/theme';

import { useShowsWatched } from './frozen';
import { useSwipeMark } from './swipeMarks';

// A five-pointed star carries its weight below its box's center, so centering the boxes makes it
// look low beside the symbol. Raising it by half a point centers its body on the capitals.
const OPTICAL_LIFT = 0.5;
/** The scale the star pops in from and shrinks out to. */
export const STAR_SMALL = 0.4;

// Built once on the JavaScript thread; the worklets capture the configs themselves.
const POP = spring('pop');
const FADE = timing(duration.fast, 'out');

/**
 * The star's entrance after a swipe: from small and clear to full size, after `delay.starPop`.
 * Under reduced motion it only fades in.
 */
export function starEntrance(reduced: boolean) {
  return (_values: EntryAnimationsValues): LayoutAnimation => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ scale: reduced ? 1 : STAR_SMALL }] },
      animations: {
        opacity: withDelay(delay.starPop, withTiming(1, FADE), ReduceMotion.Never),
        transform: [
          { scale: reduced ? 1 : withDelay(delay.starPop, withSpring(1, POP), ReduceMotion.Never) },
        ],
      },
    };
  };
}

/** The star leaving after a swipe: it shrinks and fades after `delay.starPop`, then calls `onDone`. */
function LeavingStar({
  maxScale,
  reduced,
  onDone,
}: {
  maxScale?: number;
  reduced: boolean;
  onDone: () => void;
}) {
  const { theme } = useUnistyles();
  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);
  // It starts from the star's resting state, so the first frame matches the star it replaces.
  useEffect(() => {
    opacity.set(
      withDelay(
        delay.starPop,
        withTiming(0, FADE, (finished) => {
          if (finished) scheduleOnRN(onDone);
        }),
        ReduceMotion.Never,
      ),
    );
    if (!reduced)
      scale.set(withDelay(delay.starPop, withTiming(STAR_SMALL, FADE), ReduceMotion.Never));
  }, [opacity, scale, onDone, reduced]);
  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
  }));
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
  const swiped = useSwipeMark(id);
  const reduced = useMotionPreference();
  const { theme } = useUnistyles();

  // The stock and state last rendered, and the swipe's exit while it plays, for this stock only.
  const [seen, setSeen] = useState({ id, watched });
  const [leaving, setLeaving] = useState<string | null>(null);
  if (seen.id !== id || seen.watched !== watched) {
    const unwatchedBySwipe = seen.id === id && seen.watched && !watched && swiped;
    setSeen({ id, watched });
    setLeaving(unwatchedBySwipe ? id : null);
  }

  if (!watched) {
    return leaving === id ? (
      <LeavingStar maxScale={maxScale} reduced={reduced} onDone={() => setLeaving(null)} />
    ) : null;
  }
  // `entering` applies on mount only: a swipe's commit pops the star in; anything else shows it.
  return (
    <Animated.View entering={swiped ? starEntrance(reduced) : undefined} testID="watched-star">
      <View style={styles.lift}>
        <Icon name="watched" size={STAR_SIZE} color={theme.colors.accent} maxScale={maxScale} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  lift: { transform: [{ translateY: -OPTICAL_LIFT }] },
});
