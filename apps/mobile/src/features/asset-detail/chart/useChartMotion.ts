// How a new shape reaches the chart, as plan 007, Decision 4, decides: a range switch morphs from
// the shape drawn at that moment, new data for the same range cross-fades, and a new end alone,
// such as a refetch that keeps the body, only moves the target, so a morph in flight ends on it
// without restarting. Every value lives in shared
// values, so the morph and the fade run on the UI thread with no React commit.
import { useEffect, useRef } from 'react';
import { Skia, type SkPath } from 'react-native-skia';
import {
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { duration, timing } from '@/ui/motion';

const MORPH = timing(duration.morph, 'move');
const FADE = timing(duration.standard, 'fade');

/** What the chart draws, all of it morphing together. */
export type ChartShapes = Readonly<{
  line: SkPath;
  fill: SkPath;
  /** The reference line's y, in canvas points. */
  referenceY: number;
}>;

export type ChartMotion = {
  line: SharedValue<SkPath>;
  fill: SharedValue<SkPath>;
  referenceY: SharedValue<number>;
  /** The shapes fading out after new data for the same range, or null. */
  previous: SharedValue<ChartShapes | null>;
  /** From 0 to 1 as the current shapes fade in over the previous ones; 1 at rest. */
  fade: SharedValue<number>;
};

function mix(from: ChartShapes, to: ChartShapes, t: number): ChartShapes {
  'worklet';
  if (t >= 1) return to;
  // Skia weighs its first path by t and its second by 1 - t.
  return {
    line: Skia.Path.Interpolate(to.line, from.line, t) ?? to.line,
    fill: Skia.Path.Interpolate(to.fill, from.fill, t) ?? to.fill,
    referenceY: from.referenceY + (to.referenceY - from.referenceY) * t,
  };
}

/**
 * The drawn shapes for `shapes`. A new `rangeKey` morphs, or cross-fades under reduced motion; a
 * new `dataKey` with the same range cross-fades; anything else, such as a new end alone, moves the
 * target.
 */
export function useChartMotion(
  shapes: ChartShapes,
  {
    rangeKey,
    dataKey,
    reduceMotion,
  }: { rangeKey: string; dataKey: unknown; reduceMotion: boolean },
): ChartMotion {
  const from = useSharedValue<ChartShapes>(shapes);
  const to = useSharedValue<ChartShapes>(shapes);
  const progress = useSharedValue(1);
  const previous = useSharedValue<ChartShapes | null>(null);
  const fade = useSharedValue(1);
  const keys = useRef({ rangeKey, dataKey, shapes });
  // When the morph and the fade in flight end, kept on the JavaScript thread, so a decision never
  // waits on a value read back from the UI thread, or sticks if an animation was interrupted.
  const until = useRef({ morph: 0, fade: 0 });

  useEffect(() => {
    const last = keys.current;
    keys.current = { rangeKey, dataKey, shapes };
    if (last.shapes === shapes) return;

    const now = Date.now();
    if (last.rangeKey !== rangeKey && !reduceMotion) {
      // A range switch: morph from whatever is drawn at that moment, read on the UI thread, so a
      // second switch never jumps.
      until.current.morph = now + duration.morph;
      scheduleOnUI((next: ChartShapes) => {
        'worklet';
        from.set(mix(from.get(), to.get(), progress.get()));
        to.set(next);
        progress.set(0);
        progress.set(withTiming(1, MORPH));
      }, shapes);
      return;
    }
    const morphing = now < until.current.morph;
    const fading = now < until.current.fade;
    if (last.rangeKey !== rangeKey || (last.dataKey !== dataKey && !morphing && !fading)) {
      // New data for the range, or a switch under reduced motion: cross-fade, never a morph.
      // Query's structural sharing keeps the data object when a refetch brings the same points,
      // so identical data never fades.
      until.current.fade = now + duration.standard;
      scheduleOnUI((next: ChartShapes) => {
        'worklet';
        previous.set(mix(from.get(), to.get(), progress.get()));
        from.set(next);
        to.set(next);
        progress.set(1);
        fade.set(0);
        fade.set(
          withTiming(1, FADE, (finished) => {
            if (finished) previous.set(null);
          }),
        );
      }, shapes);
      return;
    }
    // A new end alone, or new data while a morph or a fade runs: the target moves, and the morph or
    // the fade keeps its progress and ends on it.
    to.set(shapes);
    if (!morphing) from.set(shapes);
  }, [shapes, rangeKey, dataKey, reduceMotion, from, to, progress, previous, fade]);

  const drawn = useDerivedValue(() => mix(from.get(), to.get(), progress.get()));
  const line = useDerivedValue(() => drawn.get().line);
  const fill = useDerivedValue(() => drawn.get().fill);
  const referenceY = useDerivedValue(() => drawn.get().referenceY);
  return { line, fill, referenceY, previous, fade };
}
