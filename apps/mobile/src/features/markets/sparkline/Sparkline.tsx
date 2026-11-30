// A row's 1D sparkline: one Skia canvas per row, as plan 006, Decision 4, decides, drawing the
// reference, the fetched series, the live tail and the live price in the tone of the day's change.
//
// A new series cross-fades in over the old one, as Decision 5 decides, only when the series object
// changes; Query's structural sharing keeps it when the data is the same. The canvas holds two
// slots: the new series goes into the hidden one, and a shared value fades between them on the UI
// thread. Until the fade starts the old slot stays fully shown, so the first frame never jumps. A
// recycled row shows its new stock at once in the slot already showing and drops the other, so it
// never fades from another stock's line. The outgoing slot is dropped once the fade ends.
//
// Only a fade passes shared values to the paths. Skia starts a Reanimated mapper for each render of
// a canvas whose drawing holds a shared value, and that mapper redraws the view again on the UI
// thread, synchronously; on every tick of every mounted row, that doubled each draw and queued the
// extra ones until the next animated frame, which they then made late (plan 008's release profile).
// At rest one slot shows at full opacity, so a plain 1 draws the same.
//
// `scale` draws the same line larger, for a Biggest moves tile that spans the card at the largest
// text sizes: the canvas grows and the line is scaled, stroke included, so no path is rebuilt.
import type { SampledSeries } from '@markets/contracts';
import { useLayoutEffect, useState } from 'react';
import { View } from 'react-native';
import {
  cancelAnimation,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Canvas, Group, Path, Skia } from 'react-native-skia';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';

import { useLiveQuote, useQuoteTail, type Headline, type TailPoint } from '@/core/realtime';
import { useStale } from '@/core/status';
import { duration, timing } from '@/ui/motion';

import { useDayPercent } from '../row/dayChange';
import { drawSparkline, type SparkFrame } from './path';
import { sparklineSeries } from './series';

export const SPARKLINE_WIDTH = 46;
export const SPARKLINE_HEIGHT = 24;
const STROKE = 1.6;
const FRAME: SparkFrame = { width: SPARKLINE_WIDTH, height: SPARKLINE_HEIGHT, inset: STROKE / 2 };
// Built once on the JavaScript thread; the worklet captures the config itself.
const FADE = timing(duration.standard, 'fade');

type Slot = 0 | 1;

type Lines = {
  id: string;
  /** The series in each slot; the slot that isn't active holds the outgoing line, if any. */
  slots: readonly [SampledSeries | undefined, SampledSeries | undefined];
  active: Slot;
  /** How the last change arrived: a fade between series, or a reset with no animation. */
  change: 'fade' | 'reset' | 'settled';
  /** Counts changes, so a fade that ends late never drops a newer line. */
  generation: number;
};

function withSlot(slot: Slot, series: SampledSeries): Lines['slots'] {
  return slot === 0 ? [series, undefined] : [undefined, series];
}

/**
 * The lines to draw, updated in render when the row's stock or series changes, and the fade between
 * them: 0 shows the first slot and 1 the second; between them, both, cross-faded.
 */
function useLines(id: string, series: SampledSeries) {
  const [lines, setLines] = useState<Lines>(() => ({
    id,
    slots: withSlot(0, series),
    active: 0,
    change: 'reset',
    generation: 0,
  }));
  if (lines.id !== id) {
    // A recycled row: the new stock's line in the slot already showing, with nothing to fade from.
    setLines({
      id,
      slots: withSlot(lines.active, series),
      active: lines.active,
      change: 'reset',
      generation: lines.generation + 1,
    });
  } else if (lines.slots[lines.active] !== series) {
    // A new series for the same stock: into the hidden slot, keeping the old line to fade from.
    const next: Slot = lines.active === 0 ? 1 : 0;
    const slots: Lines['slots'] = next === 0 ? [series, lines.slots[1]] : [lines.slots[0], series];
    setLines({ id, slots, active: next, change: 'fade', generation: lines.generation + 1 });
  }

  const progress = useSharedValue<number>(lines.active);
  useLayoutEffect(() => {
    if (lines.change === 'settled') return;
    if (lines.change === 'reset') {
      cancelAnimation(progress);
      progress.set(lines.active);
      return;
    }
    // Drops the outgoing line once the fade ends, unless a newer change came since.
    const { generation } = lines;
    const settle = () =>
      setLines((current) => {
        const shown = current.slots[current.active];
        if (current.generation !== generation || !shown) return current;
        return { ...current, slots: withSlot(current.active, shown), change: 'settled' };
      });
    progress.set(
      withTiming(lines.active, FADE, (finished) => {
        if (finished) scheduleOnRN(settle);
      }),
    );
  }, [lines, progress]);

  return { lines, progress };
}

function skiaPath(series: SampledSeries, tail: readonly TailPoint[], headline: Headline) {
  const builder = Skia.PathBuilder.Make();
  drawSparkline(sparklineSeries(series, tail, headline), FRAME, {
    moveTo: (x, y) => void builder.moveTo(x, y),
    lineTo: (x, y) => void builder.lineTo(x, y),
    bezierCurveTo: (x1, y1, x2, y2, x, y) => void builder.cubicTo(x1, y1, x2, y2, x, y),
    closePath: () => void builder.close(),
  });
  return builder.build();
}

export function Sparkline({
  id,
  series,
  scale = 1,
}: {
  id: string;
  series: SampledSeries;
  /** How much larger than a row's to draw it, as in a stacked Biggest moves tile. */
  scale?: number;
}) {
  const headline = useLiveQuote(id);
  const tail = useQuoteTail(id);
  const percent = useDayPercent(id);
  const stale = useStale(id);
  const { theme } = useUnistyles();
  const { lines, progress } = useLines(id, series);
  const firstOpacity = useDerivedValue(() => 1 - progress.get());

  if (!headline) return <View style={styles.frame(scale)} />;
  const [first, second] = lines.slots;
  const fading = lines.change === 'fade';
  const color = stale ? theme.colors.stale : theme.colors[percent?.tone ?? 'neutral'];
  const stroke = {
    style: 'stroke',
    strokeWidth: STROKE,
    strokeCap: 'round',
    strokeJoin: 'round',
    color,
  } as const;

  const paths = (
    <>
      {first ? (
        <Path
          path={skiaPath(first, tail.points, headline)}
          opacity={fading ? firstOpacity : 1}
          {...stroke}
        />
      ) : null}
      {second ? (
        <Path
          path={skiaPath(second, tail.points, headline)}
          opacity={fading ? progress : 1}
          {...stroke}
        />
      ) : null}
    </>
  );

  return (
    <Canvas
      style={styles.frame(scale)}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {scale === 1 ? paths : <Group transform={[{ scale }]}>{paths}</Group>}
    </Canvas>
  );
}

const styles = StyleSheet.create({
  frame: (scale: number) => ({ width: SPARKLINE_WIDTH * scale, height: SPARKLINE_HEIGHT * scale }),
});
