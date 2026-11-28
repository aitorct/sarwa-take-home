// A cold link's skeleton fading into the detail screen, as docs/design/motion.md, section 4.8,
// describes and plan 007 left for plan 009. When the detail arrives on a screen that opened with
// nothing cached, the content mounts at full opacity under an opaque copy of the skeleton, which
// fades from 1 to 0 over `duration.standard` with `easing.fade` and then unmounts: a true
// cross-fade, so the content never carries opacity.
//
// The fade starts once the content's layout has held for a frame, after the header's label line and
// the tiles' columns, which measure hidden text, have settled, so nothing moves under it. The copy
// takes no touches and stays out of the accessibility tree, so the content is reachable at once.
// Its shimmer holds still, and the fade stays under reduced motion. A fade whose end never reports,
// as when the app goes to the background mid-fade, drops the copy after twice its length.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';

import { duration, timing } from '@/ui/motion';

import { DetailSkeleton } from './DetailSkeleton';

// Built once on the JavaScript thread; the worklet captures the config itself.
const FADE = timing(duration.standard, 'fade');
const FADE_TIMEOUT_MS = duration.standard * 2;

type Phase = 'waiting' | 'fading' | 'done';

export function FadeFromSkeleton({ active, children }: { active: boolean; children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>(active ? 'waiting' : 'done');
  const progress = useSharedValue(1);
  const frame = useRef<number | undefined>(undefined);

  useEffect(() => () => cancelAnimationFrame(frame.current ?? 0), []);
  useEffect(() => {
    if (phase !== 'fading') return;
    progress.set(
      withTiming(0, FADE, (finished) => {
        if (finished) scheduleOnRN(setPhase, 'done');
      }),
    );
    const timer = setTimeout(() => setPhase('done'), FADE_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [phase, progress]);

  // Each layout restarts the wait, so the fade starts on the second frame with no new layout.
  const onLayout = () => {
    cancelAnimationFrame(frame.current ?? 0);
    frame.current = requestAnimationFrame(() => {
      frame.current = requestAnimationFrame(() => setPhase('fading'));
    });
  };

  const style = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const android = Platform.OS === 'android';
  return (
    <View style={styles.content} onLayout={phase === 'waiting' ? onLayout : undefined}>
      {children}
      {phase === 'done' ? null : (
        <Animated.View
          style={[styles.overlay, style]}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          needsOffscreenAlphaCompositing={android}
          renderToHardwareTextureAndroid={android}
          testID="skeleton-fade"
        >
          <DetailSkeleton fetching={false} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // The screen's own gap between its sections, which this view now holds.
  content: { gap: 24 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: theme.colors.bg },
}));
