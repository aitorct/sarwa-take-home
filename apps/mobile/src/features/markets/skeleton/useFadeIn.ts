// Where a list is between its placeholders and its rows, as plan 006, Decision 13, and
// docs/design/motion.md, section 4.8, describe. The rows' placeholder overlays take their opacity
// from `fade.progress`.
//
// The fade starts on the UI thread once frames flow again after the first row's layout. The rest
// of the list, the Biggest moves card, the logos and the sparklines are still mounting then, which
// held the UI thread for about 150 ms on an Android release build, so a fade started at the layout
// spent most of its 200 ms without a frame and showed two in-between frames, reading as a cut
// (plan 009, task 21). Waiting for two frames in a row within 25 ms, which covers 60 and 120 Hz
// screens, lets the whole fade show; it starts after 300 ms regardless, and a JavaScript fallback
// starts it where no frames run, as in tests.
import { useEffect, useRef, useState } from 'react';
import { useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import type { ListedAsset } from '@/core/api';
import { duration, timing } from '@/ui/motion';

import type { RowLayout } from '../row/layout';

// Built once on the JavaScript thread; the worklet captures the config itself.
const FADE = timing(duration.standard, 'fade');
/** A frame within this long of the previous one counts as flowing, at 60 or 120 Hz. */
const FLOWING_FRAME_MS = 25;
/** How many flowing frames in a row start the fade. */
const FLOWING_FRAMES = 2;
/** The longest the fade waits for frames to flow, from the first frame it watches. */
const MAX_WAIT_MS = 300;
/** Where no frames run, JavaScript starts the fade after this long. */
const FALLBACK_MS = 500;

/**
 * On the UI thread: starts the fade once two frames in a row come within `FLOWING_FRAME_MS` of
 * the one before, or `MAX_WAIT_MS` after the first frame it sees. It stops as soon as `attempt`
 * no longer holds its token, when the wait is cancelled or another thread started the fade.
 */
function startWhenFlowing(
  progress: SharedValue<number>,
  attempt: SharedValue<number>,
  token: number,
  finish: (finished?: boolean) => void,
) {
  'worklet';
  let first = -1;
  let previous = -1;
  let flowing = 0;
  const step = (timestamp: number) => {
    if (attempt.get() !== token) return;
    if (first < 0) first = timestamp;
    if (previous >= 0) flowing = timestamp - previous < FLOWING_FRAME_MS ? flowing + 1 : 0;
    previous = timestamp;
    if (flowing < FLOWING_FRAMES && timestamp - first < MAX_WAIT_MS) {
      requestAnimationFrame(step);
      return;
    }
    attempt.set(0);
    progress.set(withTiming(0, FADE, finish));
  };
  requestAnimationFrame(step);
}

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
  // The token of the wait in progress, or 0; cleared by whichever thread starts the fade.
  const attempt = useSharedValue(0);
  const tokens = useRef(0);

  if (assets === undefined && phase !== 'placeholders') {
    setPhase('placeholders');
    setLaidOut(false);
    setReturns(returns + 1);
  } else if (assets !== undefined && phase === 'placeholders') {
    setPhase(assets.length > 0 ? 'fading' : 'rows');
  }

  // The fade waits for the first row's layout, once the price column is measured, then for frames
  // to flow.
  useEffect(() => {
    if (phase === 'placeholders') {
      attempt.set(0);
      progress.set(1);
      return;
    }
    if (phase !== 'fading' || !laidOut || !layout) return;
    const finish = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(setPhase, 'rows');
    };
    tokens.current += 1;
    const token = tokens.current;
    attempt.set(token);
    scheduleOnUI(startWhenFlowing, progress, attempt, token, finish);
    const fallback = setTimeout(() => {
      if (attempt.get() !== token) return;
      attempt.set(0);
      progress.set(withTiming(0, FADE, finish));
    }, FALLBACK_MS);
    return () => {
      clearTimeout(fallback);
      if (attempt.get() === token) attempt.set(0);
    };
  }, [phase, laidOut, layout, progress, attempt]);

  const fade = {
    active: phase === 'fading',
    progress,
    onRowLayout: () => setLaidOut(true),
  };
  return { phase, fade, returns };
}
