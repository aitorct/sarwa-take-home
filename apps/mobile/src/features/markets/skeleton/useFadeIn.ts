// Where a list is between its placeholders and its rows, as plan 006, Decision 13, and
// docs/design/motion.md, section 4.8, describe. The rows' placeholder overlays take their opacity
// from `fade.progress`.
import { useEffect, useState } from 'react';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { ListedAsset } from '@/core/api';
import { duration, timing } from '@/ui/motion';

import type { RowLayout } from '../row/layout';

// Built once on the JavaScript thread; the worklet captures the config itself.
const FADE = timing(duration.standard, 'fade');

/**
 * Where the list is between its placeholders and its rows: placeholders while loading, a fade
 * while the arriving rows wear their placeholders, and rows. Cached data, an empty response or an
 * error skip the fade.
 */
export function useFadeIn(
  assets: readonly ListedAsset[] | undefined,
  layout: RowLayout | undefined,
) {
  const [phase, setPhase] = useState<'placeholders' | 'fading' | 'rows'>(
    assets === undefined ? 'placeholders' : 'rows',
  );
  const [laidOut, setLaidOut] = useState(false);
  // Placeholders that return after the error or empty view fade in, as that view did; on launch
  // they show on the first frame. Each return also restarts the shimmer's wait.
  const [returns, setReturns] = useState(0);
  const progress = useSharedValue(1);

  if (assets === undefined && phase !== 'placeholders') {
    setPhase('placeholders');
    setLaidOut(false);
    setReturns(returns + 1);
  } else if (assets !== undefined && phase === 'placeholders') {
    setPhase(assets.length > 0 ? 'fading' : 'rows');
  }

  // The fade starts on the frame after the first row's layout, once the price column is measured.
  useEffect(() => {
    if (phase === 'placeholders') {
      progress.set(1);
      return;
    }
    if (phase !== 'fading' || !laidOut || !layout) return;
    progress.set(
      withTiming(0, FADE, (finished) => {
        if (finished) scheduleOnRN(setPhase, 'rows');
      }),
    );
  }, [phase, laidOut, layout, progress]);

  const fade = {
    active: phase === 'fading',
    progress,
    onRowLayout: () => setLaidOut(true),
  };
  return { phase, fade, returns };
}
