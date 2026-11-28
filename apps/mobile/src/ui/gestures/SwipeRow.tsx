// A row that swipes toward the trailing edge to reveal an action, as plan 006, Decision 6, and
// docs/design/motion.md, section 4.3, decide: a pan on Gesture Handler 3 driving shared values on
// the UI thread, with its rules in swipeMath.
//
// - The row follows the finger 1:1 after a 12-point activation, capped at the action's width with
//   resistance, and resumes from where it is when caught mid-return.
// - The action's icon and label show only once they fit the revealed width, so neither is ever
//   cut off: the icon fades in from 24 to 40 points, the label once the width reaches its own. The
//   icon grows with the offset from 56 to 88 points.
// - It arms at 88 points, where the icon reaches its full size, and disarms below 80, each change
//   playing `swipeThreshold`.
// - An armed release plays the action's toggle haptic in the same frame and calls `onCommit`. The
//   `return` variant then springs home with the row's own velocity; the `remove` variant slides to
//   the trailing edge and calls `onExited`. A cancel springs home with no commit and no haptic.
// - The action shown is held from the commit until the row covers it again, so the action just
//   taken keeps showing on the way back. Nothing renders in React before the release: the drag
//   runs on the UI thread alone.
// - The action layer sits under the opaque row, which slides over it, so the caller's card clips
//   both. It's hidden at rest and from screen readers; the row's own element carries the action.
import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { useLayoutDirection } from '@/ui/direction';
import { ICON_BOX_SCALE, Icon, iconScale as iconTextScale, type IconName } from '@/ui/icons';
import { duration, feedback, spring, timing, useMotionPreference } from '@/ui/motion';
import { ROW_TEXT_SCALE_CAP } from '@/ui/theme';

import { useSwipeExit } from './SwipeExit';
import { useSwipeSlot } from './SwipeGroup';
import {
  iconOpacity,
  iconScale,
  labelOpacity,
  nextArmed,
  releaseCommits,
  releaseVelocity,
  SWIPE,
  swipeOffset,
  swipeTravel,
  towardTrailing,
} from './swipeMath';

// Built once on the JavaScript thread; the worklets capture the configs and players themselves.
const RETURN = spring('swipeReturn');
const RETURN_REDUCED = timing(duration.fast, 'out');
const EXIT = timing(duration.standard, 'out');
const CONTENT_FADE = timing(duration.fast, 'fade');
const playThreshold = feedback.swipeThreshold.play;
const playToggleOn = feedback.toggleOn.play;
const playToggleOff = feedback.toggleOff.play;

/** The action's text and icon grow with the text size up to the row's cap, inside its 88 points. */
const TEXT_SCALE_CAP = ROW_TEXT_SCALE_CAP;
const ICON_SIZE = 22;

export type SwipeAction = {
  /** Tells actions apart, such as "watch" and "unwatch". */
  key: string;
  label: string;
  icon: IconName;
  /** The haptic an armed release plays. */
  feedback: 'toggleOn' | 'toggleOff';
};

export type SwipeRowProps = {
  /** The row's identity. When it changes, as on recycling, the row resets with no animation. */
  resetKey: string;
  /** What a swipe on the row would do now. */
  action: SwipeAction;
  /** Called on the JavaScript thread after an armed release. */
  onCommit: () => void;
  /** `return` springs home after every release; `remove` slides out after a commit. */
  variant?: 'return' | 'remove';
  /** The `remove` variant's end: the row has left, or at once under reduced motion. */
  onExited?: () => void;
  /** Starts the `remove` variant's exit with no swipe, as a removal from a menu does. */
  exit?: boolean;
  /** For tests: names the gesture, the moving row as `<testID>-row` and the icon `<testID>-icon`. */
  testID?: string;
  children: ReactNode;
};

export function SwipeRow({
  resetKey,
  action,
  onCommit,
  variant = 'return',
  onExited,
  exit = false,
  testID,
  children,
}: SwipeRowProps) {
  const { theme } = useUnistyles();
  const rtl = useLayoutDirection() === 'rtl';
  const reduced = useMotionPreference();
  const sign = rtl ? -1 : 1;
  const token = useId();
  const slot = useSwipeSlot();
  const after = useSwipeExit();
  const afterStart = after?.start;
  // A removed row's action content: where it holds once the row starts sliding out, and its fade.
  const heldAt = useSharedValue(0);
  const contentFade = useSharedValue(1);

  const offset = useSharedValue(0);
  const armed = useSharedValue(false);
  // Whether this gesture moves the row: false while another row holds the slot, or after a remove.
  const moving = useSharedValue(false);
  const exiting = useSharedValue(false);
  // The travel the row's offset corresponds to at activation: 12 points from rest, or more for a
  // row caught mid-return. The finger's travel past the activation distance adds to it, so the
  // offset is the finger's travel less 12 points, as the spec asks, and never jumps.
  const startTravel = useSharedValue(0);
  // The icon's drawn width at the current text size, so it never fades in before it fits.
  const iconWidth =
    ICON_SIZE * ICON_BOX_SCALE * iconTextScale(useWindowDimensions().fontScale, TEXT_SCALE_CAP);
  const commitOn = useSharedValue(true);
  const width = useSharedValue(0);
  // The label's width as laid out, so it shows only once the revealed width can hold it.
  const labelWidth = useSharedValue<number>(SWIPE.width);

  // The action held from the commit until the row covers it, for this row's stock only. `holding`
  // mirrors it for the worklets: a drag that catches the row on its way home drops it, so the row
  // shows the action its release would take.
  const [held, setHeld] = useState<{ key: string; action: SwipeAction } | null>(null);
  const holding = useSharedValue(false);
  const shown = held?.key === resetKey ? held.action : action;

  // A recycled row shows another stock, so it drops any offset, arming and exit at once. Skipped
  // on first mount, and on a re-render with the same key, which leaves a return alone.
  const mounted = useRef(false);
  useLayoutEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    cancelAnimation(offset);
    offset.set(0);
    armed.set(false);
    moving.set(false);
    exiting.set(false);
    cancelAnimation(contentFade);
    contentFade.set(1);
    if (slot.get() === token) slot.set(null);
    // A cell recycled back to the same stock mid-return mustn't show the old action again.
    if (holding.get()) {
      holding.set(false);
      scheduleOnRN(setHeld, null);
    }
  }, [resetKey, offset, armed, moving, exiting, contentFade, slot, token, holding]);

  // A row that unmounts while away from home, such as a removed row, frees the list's slot, or no
  // other row could swipe again.
  useEffect(
    () => () => {
      if (slot.get() === token) slot.set(null);
    },
    [slot, token],
  );

  // Back home: release the held action and the slot.
  const settleHome = () => {
    'worklet';
    armed.set(false);
    if (slot.get() === token) slot.set(null);
    holding.set(false);
    scheduleOnRN(setHeld, null);
  };

  // The action just taken keeps showing while the store's change gives the row its next one: both
  // updates land in one render.
  const commit = (taken: SwipeAction) => {
    setHeld({ key: resetKey, action: taken });
    onCommit();
  };
  const exited = () => onExited?.();

  // The `remove` variant's exit: from where the row is to the trailing edge, then gone. A commit
  // starts it at release, and `exit` starts it from rest, as the menu and the screen reader do.
  // From its first frame the action's content holds where it is and fades, and what follows, the
  // Watchlist's closing slot, starts in the same frame.
  const slideOut = () => {
    'worklet';
    if (exiting.get()) return;
    exiting.set(true);
    // The row takes no more swipes, so another row may swipe at once.
    if (slot.get() === token) slot.set(null);
    // Under reduced motion what follows, such as the Watchlist's slot, goes in this frame.
    if (reduced) {
      afterStart?.();
      scheduleOnRN(exited);
      return;
    }
    cancelAnimation(offset);
    heldAt.set(Math.max(offset.get(), SWIPE.width));
    contentFade.set(withTiming(0, CONTENT_FADE));
    afterStart?.();
    offset.set(
      withTiming(width.get(), EXIT, (finished) => {
        if (finished) scheduleOnRN(exited);
      }),
    );
  };

  // A removal from the menu or a screen reader slides the row out from rest, once, when `exit`
  // turns on; the slide reads this render's values.
  const startExit = useEffectEvent(() => scheduleOnUI(slideOut));
  useEffect(() => {
    if (exit && variant === 'remove') startExit();
  }, [exit, variant]);

  const pan = usePanGesture({
    activeOffsetX: sign * SWIPE.activation,
    failOffsetY: [-10, 10],
    maxPointers: 1,
    testID,
    onActivate: () => {
      'worklet';
      const owner = slot.get();
      if (exiting.get() || (owner !== null && owner !== token)) {
        moving.set(false);
        return;
      }
      moving.set(true);
      slot.set(token);
      if (holding.get()) {
        holding.set(false);
        scheduleOnRN(setHeld, null);
      }
      cancelAnimation(offset);
      const current = offset.get();
      startTravel.set(swipeTravel(current));
      armed.set(current >= SWIPE.width);
      commitOn.set(action.feedback === 'toggleOn');
    },
    onUpdate: (event) => {
      'worklet';
      if (!moving.get()) return;
      const travel = startTravel.get() + towardTrailing(event.translationX, rtl) - SWIPE.activation;
      const next = swipeOffset(travel);
      offset.set(next);
      const nowArmed = nextArmed(armed.get(), next);
      if (nowArmed !== armed.get()) {
        armed.set(nowArmed);
        playThreshold();
      }
    },
    onDeactivate: (event) => {
      'worklet';
      if (!moving.get()) return;
      moving.set(false);
      const commits = releaseCommits(armed.get(), event.canceled);
      if (commits) {
        if (commitOn.get()) playToggleOn();
        else playToggleOff();
        holding.set(true);
        scheduleOnRN(commit, action);
      } else {
        // A release that doesn't commit, such as a cancel while armed, disarms at once.
        armed.set(false);
      }
      if (commits && variant === 'remove') {
        slideOut();
        return;
      }
      const home = (finished?: boolean) => {
        'worklet';
        if (finished) settleHome();
      };
      if (reduced) {
        offset.set(withTiming(0, RETURN_REDUCED, home));
        return;
      }
      const travel = startTravel.get() + towardTrailing(event.translationX, rtl) - SWIPE.activation;
      const velocity = releaseVelocity(towardTrailing(event.velocityX, rtl), travel);
      offset.set(withSpring(0, { ...RETURN, velocity }, home));
    },
  });

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sign * offset.get() }],
  }));
  // The action exists only while the row has moved away. At rest it's hidden, so nothing shows
  // around the row when the system lifts it, as iOS's context menu does, or at its anti-aliased
  // edges.
  const layerStyle = useAnimatedStyle(() => ({
    opacity: offset.get() > 0 ? 1 : 0,
  }));
  // The icon and label, centered in the revealed width.
  // Once the row starts sliding out, the content holds where it was rather than crossing the card.
  const contentStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: sign * ((exiting.get() ? heldAt.get() : offset.get()) / 2 - SWIPE.width / 2) },
    ],
  }));
  // The icon fades in once it fits and grows toward the threshold, reaching its full size where
  // the swipe arms. Reduced motion drops only the growth.
  const iconStyle = useAnimatedStyle(() => {
    const shownOffset = offset.get();
    return {
      opacity: iconOpacity(shownOffset, iconWidth) * contentFade.get(),
      transform: [{ scale: reduced ? 1 : iconScale(shownOffset) }],
    };
  });
  // The label shows once the revealed width can hold it, after the icon.
  const labelStyle = useAnimatedStyle(() => ({
    opacity: labelOpacity(offset.get(), labelWidth.get()) * contentFade.get(),
  }));

  const onLayout = (event: LayoutChangeEvent) => width.set(event.nativeEvent.layout.width);
  const onLabelLayout = (event: LayoutChangeEvent) =>
    labelWidth.set(event.nativeEvent.layout.width);

  return (
    <View style={styles.container} onLayout={onLayout}>
      <Animated.View
        style={[styles.layer, layerStyle]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Animated.View style={[styles.content, contentStyle]}>
          <Animated.View style={iconStyle} testID={testID && `${testID}-icon`}>
            <Icon
              name={shown.icon}
              size={ICON_SIZE}
              color={theme.colors.onAccent}
              maxScale={TEXT_SCALE_CAP}
            />
          </Animated.View>
          <Animated.Text
            style={[styles.label, labelStyle]}
            numberOfLines={2}
            maxFontSizeMultiplier={TEXT_SCALE_CAP}
            onLayout={onLabelLayout}
          >
            {shown.label}
          </Animated.Text>
        </Animated.View>
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={rowStyle} testID={testID && `${testID}-row`}>
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: { position: 'relative' },
  layer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.accent,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  content: {
    width: SWIPE.width,
    alignItems: 'center',
    gap: theme.space[1],
    paddingHorizontal: theme.space[1],
  },
  label: {
    ...theme.typography.actionLabel,
    color: theme.colors.onAccent,
    textAlign: 'center',
  },
}));
