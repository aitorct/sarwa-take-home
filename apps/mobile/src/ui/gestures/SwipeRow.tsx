// A row that swipes toward the trailing edge to reveal an action, as plan 006, Decision 6,
// decides: a pan on Gesture Handler 3 driving a shared value on the UI thread. The action layer
// sits under the row, which slides over it, so the caller's card clips both.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { I18nManager, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import { spring } from '@/ui/motion';

import { SWIPE, swipeOffset } from './swipeMath';

// Built once on the JavaScript thread; the worklets capture the config itself.
const RETURN = spring('swipeReturn');

export type SwipeRowProps = {
  /** The row's identity. When it changes, as on recycling, the row resets with no animation. */
  resetKey: string;
  /** What the swipe reveals, drawn under the row from its leading edge. */
  action: ReactNode;
  children: ReactNode;
};

export function SwipeRow({ resetKey, action, children }: SwipeRowProps) {
  const offset = useSharedValue(0);
  // Toward the trailing edge: right in left-to-right layouts, left in right-to-left ones.
  const sign = I18nManager.isRTL ? -1 : 1;

  // A recycled row shows another stock, so it drops any offset at once. Skipped on first mount.
  const mounted = useRef(false);
  useLayoutEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    cancelAnimation(offset);
    offset.set(0);
  }, [resetKey, offset]);

  const pan = usePanGesture({
    activeOffsetX: sign * SWIPE.activation,
    failOffsetY: [-10, 10],
    maxPointers: 1,
    onUpdate: (event) => {
      'worklet';
      offset.set(swipeOffset(sign * event.translationX));
    },
    onDeactivate: () => {
      'worklet';
      offset.set(withSpring(0, RETURN));
    },
  });

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sign * offset.get() }],
  }));
  // The action exists only while the row has moved away. At rest it's hidden, so nothing shows
  // around the row when the system lifts it, as iOS's context menu does, or at its anti-aliased
  // edges.
  const actionStyle = useAnimatedStyle(() => ({
    opacity: offset.get() > 0 ? 1 : 0,
  }));

  return (
    <View style={styles.container}>
      <Animated.View
        style={[styles.action, actionStyle]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {action}
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={rowStyle}>{children}</Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: { position: 'relative' },
  action: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.accent,
  },
}));
