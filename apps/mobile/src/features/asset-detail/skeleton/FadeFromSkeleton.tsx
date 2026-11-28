// A cold link's skeleton and its fade into the detail screen, as docs/design/motion.md, section
// 4.8, describes. While nothing is cached, the skeleton fills the screen. When the stock arrives,
// the content mounts at full opacity, and the same skeleton moves over it, opaque, then fades from 1
// to 0 over `duration.standard` with `easing.fade` and unmounts: a true cross-fade, so the content
// never carries opacity. Keeping the one skeleton keeps its chart line drawn, since a new Skia
// canvas stays blank until the JavaScript thread, busy with the content's first renders, draws it;
// its shimmer holds still as it starts to cover.
//
// The fade starts once the content's layout has held for a frame, after the header's label line and
// the tiles' columns, which measure hidden text, have settled, so nothing moves under it. The
// covering skeleton takes no touches and leaves the accessibility tree, so the content is reachable
// at once, and the fade stays under reduced motion. A fade whose end never reports, as when the app
// goes to the background mid-fade, drops the skeleton after twice its length.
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

export function FadeFromSkeleton({
  ready,
  fetching,
  children,
}: {
  /** Whether the stock is known, so the content can show. */
  ready: boolean;
  /** Whether the detail's request runs, so the skeleton's shimmer sweeps. */
  fetching: boolean;
  children: ReactNode;
}) {
  // A screen that opens with its stock cached never shows the skeleton.
  const [phase, setPhase] = useState<Phase>(ready ? 'done' : 'waiting');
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
  const covering = ready && phase !== 'done';
  const android = Platform.OS === 'android';
  return (
    <View>
      {ready ? (
        <View style={styles.content} onLayout={phase === 'waiting' ? onLayout : undefined}>
          {children}
        </View>
      ) : null}
      {ready && phase === 'done' ? null : (
        <Animated.View
          style={[covering && styles.overlay, style]}
          pointerEvents={covering ? 'none' : 'auto'}
          accessibilityElementsHidden={covering}
          importantForAccessibility={covering ? 'no-hide-descendants' : 'auto'}
          needsOffscreenAlphaCompositing={android && covering}
          renderToHardwareTextureAndroid={android && covering}
          testID="detail-skeleton"
        >
          <DetailSkeleton fetching={fetching} frozen={covering} />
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
