// The detail chart, as plan 007, Decisions 2 to 7 and 13, describe. Victory Native measures the
// canvas, owns the scales and the press gesture, and hands over each point's canvas position; the
// app draws the line, fill, reference line, live dot and scrub on those points, and morphs them
// with its own hook, because Victory's `animate` remounts the path. The high and low labels and
// the time chip are React Native text over the canvas, so they follow the system's text size.
import { useEffect, useMemo, useRef } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import {
  Canvas,
  Circle,
  DashPathEffect,
  Group,
  Line,
  LinearGradient,
  Path,
  rect,
  vec,
} from 'react-native-skia';
import Animated, {
  FadeIn,
  FadeOut,
  interpolateColor,
  LayoutAnimationConfig,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';
import { CartesianChart, useAreaPath, useLinePath, type PointsArray } from 'victory-native';

import {
  delay,
  duration,
  easing,
  feedback,
  interval,
  timing,
  useMotionPreference,
} from '@/ui/motion';

import { ARMED, boundaryCrossed, hapticAllowed, type Armed } from './boundary';
import type { ChartPoint } from './resample';
import { nearestIndex, useScrub, type ScrubStore } from './scrub';
import { useChartMotion, type ChartShapes } from './useChartMotion';

/** The plot's height: the line's travel from the high to the low. */
export const PLOT_HEIGHT = 240;
/** The live dot's radius; its halo grows to 2.5 times it. */
const DOT = 4;
const HALO = DOT * 2.5;
/** Chart text grows with the system's text size up to this scale, so the chart keeps its height. */
export const CHART_TEXT_SCALE_CAP = 1.3;
/** The time chip's vertical padding. */
const CHIP_PADDING = 4;

// Built once on the JavaScript thread; worklets capture the configs themselves.
// A scrub's start and end dissolve evenly over `duration.standard`: the cursor, the dim after it, the
// fill, the labels, the time chip and the live dot all follow one value. An ease-out at
// `duration.fast` did most of its change in the first frame and read as a snap.
const SCRUB_FADE = timing(duration.standard, 'fade');
const PULSE = timing(duration.pulseLive, 'linear');
const DOT_FADE = timing(duration.fast, 'out');
const DIM = timing(duration.standard, 'fade');
const BRIGHTEN = timing(duration.morph, 'move');
// The labels' fades in a range switch: out as the morph starts, in over its last duration.fast.
const LABELS_OUT = FadeOut.duration(duration.fast)
  .easing(easing('out'))
  .reduceMotion(ReduceMotion.Never);
const LABELS_IN = FadeIn.delay(duration.morph - duration.fast)
  .duration(duration.fast)
  .easing(easing('out'))
  .reduceMotion(ReduceMotion.Never);
// Under reduced motion they cross-fade with the lines.
const LABELS_OUT_REDUCED = FadeOut.duration(duration.standard)
  .easing(easing('fade'))
  .reduceMotion(ReduceMotion.Never);
const LABELS_IN_REDUCED = FadeIn.duration(duration.standard)
  .easing(easing('fade'))
  .reduceMotion(ReduceMotion.Never);

/** The band above and below the plot that holds the labels and the time chip. */
export function chartBand(fontScale: number): number {
  const scale = Math.min(Math.max(fontScale, 1), CHART_TEXT_SCALE_CAP);
  // Rounded, so at the 1.3 cap each band grows 4 points and the chart 8, as the spec says.
  return Math.round(14 * scale) + CHIP_PADDING * 2;
}

export type ChartLabels = Readonly<{
  high: string;
  low: string;
  highIndex: number;
  lowIndex: number;
}>;

export type PriceChartProps = {
  /** The drawn points: the same count for every range, ending at the live price. */
  points: readonly ChartPoint[];
  /** The range drawn; a new one morphs. */
  rangeKey: string;
  /** The range's fetched data; a new one with the same range cross-fades. */
  dataKey: unknown;
  /** The live dot, on 1D while the line follows the live price. */
  liveDot: boolean;
  stale: boolean;
  /** The line dims while a slow range loads. */
  dimmed: boolean;
  /** Scrubbing is on while a full-strength line is drawn. */
  scrubbable: boolean;
  labels: ChartLabels;
  scrub: ScrubStore;
  /** Called once per change of the matched point, and with null on release. */
  onScrub: (index: number | null) => void;
  /** The screen's scroll view, which a held press keeps from scrolling. */
  scrollGesture?: ReturnType<typeof Gesture.Native>;
};

type Datum = { ts: number; value: number };

/**
 * The points with their values normalized to 0–1 over the line's low and high. Victory always
 * rounds its y scale to "nice" values, which would leave space above or below the line; 0 and 1
 * are already nice. A flat line sits in the middle.
 */
function normalized(points: readonly ChartPoint[]): Datum[] {
  let low = Infinity;
  let high = -Infinity;
  for (const point of points) {
    low = Math.min(low, point.value);
    high = Math.max(high, point.value);
  }
  const span = high - low;
  return points.map(({ ts, value }) => ({ ts, value: span > 0 ? (value - low) / span : 0.5 }));
}

export function PriceChart(props: PriceChartProps) {
  const { points, liveDot, scrubbable, scrub, onScrub, labels, scrollGesture } = props;
  const { width, fontScale } = useWindowDimensions();
  const band = chartBand(fontScale);
  const height = PLOT_HEIGHT + band * 2;
  const reduced = useMotionPreference();
  // Victory sorts its data in place, so it gets its own array.
  const data = useMemo(() => normalized(points), [points]);

  // The extremes the boundary haptic checks, frozen while a scrub runs (plan 007, Decision 7).
  const extremes = useSharedValue({ high: labels.highIndex, low: labels.lowIndex });
  useEffect(() => {
    extremes.set({ high: labels.highIndex, low: labels.lowIndex });
  }, [extremes, labels.highIndex, labels.lowIndex]);

  useScrubFeedback({ scrub, extremes, reduced, onScrub });

  // The app's own pan: it activates after a 150 ms hold, matches the finger to the nearest point
  // on the UI thread, and keeps the scroll view from scrolling while it runs.
  const gesture = useMemo(() => {
    const match = (x: number) => {
      'worklet';
      const { xs, ys } = scrub.positions.get();
      const index = nearestIndex(xs, x);
      if (index < 0) return;
      scrub.x.set(xs[index]!);
      scrub.y.set(ys[index]!);
      scrub.index.set(index);
    };
    let pan = Gesture.Pan()
      .activateAfterLongPress(delay.scrubHold)
      .enabled(scrubbable)
      .onStart((event) => match(event.x))
      .onUpdate((event) => match(event.x))
      .onFinalize(() => scrub.index.set(-1));
    if (scrollGesture) pan = pan.blocksExternalGesture(scrollGesture);
    return Gesture.Race(pan);
  }, [scrub, scrubbable, scrollGesture]);

  // The live dot draws on a canvas of its own over the chart, so its pulse redraws two circles
  // rather than every path in the chart on each frame. The chart's layers write where the line
  // ends, its color and its dim here.
  const dot = {
    end: useSharedValue({ x: -100, y: -100 }),
    color: useSharedValue('transparent'),
    dim: useSharedValue(1),
  };

  // Where the labels sit, from Victory's scales, written on every new scale without a render.
  // Unknown until the chart's first scale, and hidden until then.
  const labelPositions = useSharedValue({ highX: NaN, highY: NaN, lowX: NaN, lowY: NaN });
  const onScaleChange = (xScale: (value: number) => number, yScale: (value: number) => number) => {
    const high = data[labels.highIndex];
    const low = data[labels.lowIndex];
    if (!high || !low) return;
    labelPositions.set({
      highX: xScale(high.ts),
      highY: yScale(high.value),
      lowX: xScale(low.ts),
      lowY: yScale(low.value),
    });
  };

  return (
    <View style={styles.chart(height)}>
      <CartesianChart
        data={data}
        xKey="ts"
        yKeys={['value']}
        explicitSize={{ width, height }}
        // The bands hold the labels and the time chip; with the live dot, the line ends inset by
        // the halo's radius, so the pulse is never cut by the screen's edge. Padding rather than
        // domain padding, which Victory's rounding would widen.
        padding={{ top: band, bottom: band, left: 0, right: liveDot ? HALO : 0 }}
        customGestures={gesture}
        onScaleChange={onScaleChange}
        // No axes, ticks or frame: the line, its labels and the reference line say it all.
        xAxis={{ tickCount: 0, lineWidth: 0, labelColor: 'transparent' }}
        yAxis={[{ tickCount: 0, lineWidth: 0, labelColor: 'transparent' }]}
        frame={{ lineWidth: 0 }}
        // Victory clips its children to the plot, which would cut the dot, its halo and the
        // stroke at the peaks, so the chart draws outside it.
        renderOutside={({ points: drawn, yScale }) => (
          <ChartLayers
            {...props}
            drawn={drawn.value}
            width={width}
            height={height}
            referenceY={yScale(data[0]?.value ?? 0.5)}
            band={band}
            reduced={reduced}
            dot={dot}
          />
        )}
      >
        {() => null}
      </CartesianChart>
      <View style={styles.overlay} pointerEvents="none">
        <Canvas style={styles.dotCanvas(width, height)}>
          <LiveDot
            shown={liveDot}
            end={dot.end}
            color={dot.color}
            dim={dot.dim}
            stale={props.stale}
            scrubVisible={scrub.visible}
            reduced={reduced}
          />
        </Canvas>
      </View>
      <ExtremeLabels {...props} positions={labelPositions} band={band} reduced={reduced} />
      <TimeChip scrub={scrub} band={band} />
    </View>
  );
}

/**
 * Plays the scrub's haptics from the UI thread and reports each change of the matched point to
 * JavaScript: `scrubStart` as a press activates, `scrubBoundary` when the cursor reaches or passes
 * the high or low, sharing one `interval.hapticMin` gate. Ticks move nothing here, since the
 * extremes freeze at activation.
 */
function useScrubFeedback({
  scrub,
  extremes,
  reduced,
  onScrub,
}: {
  scrub: ScrubStore;
  extremes: SharedValue<{ high: number; low: number }>;
  reduced: boolean;
  onScrub: (index: number | null) => void;
}) {
  const frozen = useSharedValue({ high: -1, low: -1 });
  const armed = useSharedValue<Armed>(ARMED);
  const lastHapticAt = useSharedValue<number | undefined>(undefined);
  const { visible } = scrub;

  // A tick during a scrub moves the line's end, and can rescale every point, while the finger holds
  // still, so the cursor follows its matched point to where the point is now drawn.
  useAnimatedReaction(
    () => scrub.positions.get(),
    (positions, previous) => {
      if (positions === previous) return;
      const index = scrub.index.get();
      if (index < 0) return;
      const x = positions.xs[index];
      const y = positions.ys[index];
      if (x === undefined || y === undefined) return;
      scrub.x.set(x);
      scrub.y.set(y);
    },
  );

  useAnimatedReaction(
    () => scrub.index.get(),
    (index, previous) => {
      if (index === previous) return;
      const was = previous ?? -1;
      const now = Date.now();
      if (index >= 0 && was < 0) {
        // The press activated: freeze the extremes, show the cursor and play the start. An extreme
        // the finger lands on or beside starts disarmed, so its jitter never fires.
        const landed = extremes.get();
        frozen.set(landed);
        armed.set(boundaryCrossed(-1, index, landed.high, landed.low, ARMED).armed);
        visible.set(reduced ? 1 : withTiming(1, SCRUB_FADE));
        if (hapticAllowed(now, lastHapticAt.get(), interval.hapticMin)) {
          feedback.scrubStart.play();
          lastHapticAt.set(now);
        }
      } else if (index >= 0) {
        const { high, low } = frozen.get();
        const result = boundaryCrossed(was, index, high, low, armed.get());
        armed.set(result.armed);
        if (result.fire && hapticAllowed(now, lastHapticAt.get(), interval.hapticMin)) {
          feedback.scrubBoundary.play();
          lastHapticAt.set(now);
        }
      } else {
        visible.set(reduced ? 0 : withTiming(0, SCRUB_FADE));
      }
      scheduleOnRN(onScrub, index >= 0 ? index : null);
    },
  );
}

/** What the chart's layers tell the live dot's canvas. */
type DotValues = {
  end: SharedValue<{ x: number; y: number }>;
  color: SharedValue<string>;
  dim: SharedValue<number>;
};

type LayersProps = PriceChartProps & {
  dot: DotValues;
  drawn: PointsArray;
  width: number;
  height: number;
  referenceY: number;
  band: number;
  reduced: boolean;
};

function ChartLayers({
  drawn,
  width,
  height,
  referenceY,
  rangeKey,
  dataKey,
  stale,
  dimmed,
  scrub,
  reduced,
  band,
  dot,
}: LayersProps) {
  const { theme } = useUnistyles();
  const { path: line } = useLinePath(drawn, { curveType: 'monotoneX' });
  // The fill reaches the canvas's bottom, below the low label's band.
  const { path: fill } = useAreaPath(drawn, height, { curveType: 'monotoneX' });

  // The gesture matches the finger against the points' positions.
  useEffect(() => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const point of drawn) {
      xs.push(point.x);
      ys.push(typeof point.y === 'number' ? point.y : 0);
    }
    scrub.positions.set({ xs, ys });
  }, [drawn, scrub.positions]);
  const shapes = useMemo<ChartShapes>(() => ({ line, fill, referenceY }), [line, fill, referenceY]);
  const motion = useChartMotion(shapes, { rangeKey, dataKey, reduceMotion: reduced });

  // Stale turns the line and dot gray; a slow range dims the line and fill.
  const staleness = useSharedValue(stale ? 1 : 0);
  useEffect(() => {
    staleness.set(
      reduced ? (stale ? 1 : 0) : withTiming(stale ? 1 : 0, timing(duration.standard, 'fade')),
    );
  }, [stale, reduced, staleness]);
  const dim = useSharedValue(dimmed ? 0.35 : 1);
  useEffect(() => {
    dim.set(withTiming(dimmed ? 0.35 : 1, dimmed ? DIM : BRIGHTEN));
  }, [dimmed, dim]);
  const lineColor = useDerivedValue(() =>
    interpolateColor(staleness.get(), [0, 1], [theme.colors.chartLine, theme.colors.stale]),
  );
  const fillTop = useDerivedValue(() =>
    interpolateColor(staleness.get(), [0, 1], [theme.colors.chartFill, `${theme.colors.stale}29`]),
  );
  const fillColors = useDerivedValue(() => [
    fillTop.get(),
    `${theme.colors.chartFill.slice(0, 7)}00`,
  ]);

  // The scrub splits the line at the cursor: full before it, dimmed after it, the fill only before.
  const { visible } = scrub;
  const split = useDerivedValue(() => (visible.get() > 0 ? scrub.x.get() : width));
  const before = useDerivedValue(() => rect(0, 0, split.get(), height));
  const after = useDerivedValue(() =>
    rect(split.get(), 0, Math.max(0, width - split.get()), height),
  );
  const afterLine = useDerivedValue(() => 1 - 0.7 * visible.get());
  const afterFill = useDerivedValue(() => 1 - visible.get());
  const currentOpacity = motion.fade;
  const previousOpacity = useDerivedValue(() => 1 - motion.fade.get());
  const previousLine = useDerivedValue(() => motion.previous.get()?.line ?? motion.line.get());
  const previousFill = useDerivedValue(() => motion.previous.get()?.fill ?? motion.fill.get());
  const hasPrevious = useDerivedValue(() => (motion.previous.get() ? 1 : 0));

  // The live dot's canvas follows the drawn line's end, through ticks and morphs alike, and takes
  // the line's color and dim.
  useAnimatedReaction(
    () => {
      const path = motion.line.get();
      return typeof path?.getLastPt === 'function' ? path.getLastPt() : null;
    },
    (end) => {
      if (end) dot.end.set({ x: end.x, y: end.y });
    },
  );
  useAnimatedReaction(
    () => lineColor.get(),
    (color) => dot.color.set(color),
  );
  useAnimatedReaction(
    () => dim.get(),
    (value) => dot.dim.set(value),
  );

  const referenceStart = useDerivedValue(() => vec(0, motion.referenceY.get()));
  const referenceEnd = useDerivedValue(() => vec(width, motion.referenceY.get()));

  const gradientStart = vec(0, band);
  const gradientEnd = vec(0, height);

  const lineLayer = (path: SharedValue<ReturnType<typeof useLinePath>['path']>) => (
    <Path
      path={path}
      style="stroke"
      strokeWidth={2}
      strokeCap="round"
      strokeJoin="round"
      color={lineColor}
    />
  );
  const fillLayer = (path: SharedValue<ReturnType<typeof useAreaPath>['path']>) => (
    <Path path={path}>
      <LinearGradient start={gradientStart} end={gradientEnd} colors={fillColors} />
    </Path>
  );

  return (
    <Group opacity={dim}>
      <Line
        p1={referenceStart}
        p2={referenceEnd}
        color={theme.colors.chartReference}
        strokeWidth={1}
      >
        <DashPathEffect intervals={[2, 3]} />
      </Line>
      {/* The shapes fading out after new data for the same range, drawn under the new ones. The
          two cross-fade with plain opacity: plus blending in an offscreen layer would keep their
          crossings at the line's resting color, but its layers draw on every frame, which cost
          14 late frames in plan 007's frame check on the Android emulator. */}
      <Group opacity={previousOpacity}>
        <Group opacity={hasPrevious}>
          {fillLayer(previousFill)}
          {lineLayer(previousLine)}
        </Group>
      </Group>
      <Group opacity={currentOpacity}>
        <Group clip={before}>
          {fillLayer(motion.fill)}
          {lineLayer(motion.line)}
        </Group>
        <Group clip={after}>
          <Group opacity={afterFill}>{fillLayer(motion.fill)}</Group>
          <Group opacity={afterLine}>{lineLayer(motion.line)}</Group>
        </Group>
      </Group>
      <ScrubCursor scrub={scrub} top={band} bottom={height} />
    </Group>
  );
}

/**
 * The live dot on 1D, plan 007, Decision 13, on a canvas of its own over the chart, so the pulse
 * never redraws the chart's paths: it sits on the drawn line's end, which the chart's layers read
 * from the path on the UI thread, so it follows a tick and a morph alike. A halo grows from 1 to 2.5 times the
 * dot while fading from 0.35 to 0, repeating over `duration.pulseLive`, and stops while stale. While
 * scrubbing, the header shows the scrubbed point rather than the current price, so the dot and its
 * halo fade out as the cursor fades in, and back as it fades out, the loop restarting at scale 1,
 * where the dot covers the halo.
 * Leaving 1D, the dot fades out over `duration.fast` as the line's end moves away; arriving on 1D,
 * it fades in over the morph's last `duration.fast`.
 */
function LiveDot({
  shown,
  end,
  color,
  dim,
  stale,
  scrubVisible,
  reduced,
}: {
  shown: boolean;
  end: SharedValue<{ x: number; y: number }>;
  color: SharedValue<string>;
  dim: SharedValue<number>;
  stale: boolean;
  scrubVisible: SharedValue<number>;
  reduced: boolean;
}) {
  const present = useSharedValue(shown ? 1 : 0);
  useEffect(() => {
    if (reduced) present.set(shown ? 1 : 0);
    else if (shown) present.set(withDelay(duration.morph - duration.fast, withTiming(1, DOT_FADE)));
    else present.set(withTiming(0, DOT_FADE));
  }, [present, reduced, shown]);

  const pulse = useSharedValue(0);
  const pulsing = shown && !reduced && !stale;
  const wasPulsing = useRef(false);
  useEffect(() => {
    if (pulsing) {
      pulse.set(0);
      pulse.set(withRepeat(withTiming(1, PULSE), -1, false));
    } else if (stale && wasPulsing.current) {
      // Going stale, the halo finishes its fade and stops, so no ring is left frozen.
      const remaining = Math.round((1 - pulse.get()) * duration.pulseLive);
      pulse.set(withTiming(1, timing(remaining, 'linear')));
    } else {
      // At rest: at the loop's end while stale, where the halo is clear, and at its start
      // otherwise, where the dot covers it.
      pulse.set(stale ? 1 : 0);
    }
    wasPulsing.current = pulsing;
  }, [pulse, pulsing, stale]);
  // A release starts the loop again at scale 1, so the halo never reappears mid-pulse.
  useAnimatedReaction(
    () => scrubVisible.get() >= 1,
    (full, wasFull) => {
      if (wasFull && !full && pulsing) {
        pulse.set(0);
        pulse.set(withRepeat(withTiming(1, PULSE), -1, false));
      }
    },
  );

  const cx = useDerivedValue(() => end.get().x);
  const cy = useDerivedValue(() => end.get().y);
  const haloRadius = useDerivedValue(() => DOT * (1 + 1.5 * pulse.get()));
  const haloOpacity = useDerivedValue(
    () => 0.35 * (1 - pulse.get()) * (1 - scrubVisible.get()) * present.get() * dim.get(),
  );
  const dotOpacity = useDerivedValue(() => (1 - scrubVisible.get()) * present.get() * dim.get());
  return (
    <Group>
      <Circle cx={cx} cy={cy} r={haloRadius} color={color} opacity={haloOpacity} />
      <Circle cx={cx} cy={cy} r={DOT} color={color} opacity={dotOpacity} />
    </Group>
  );
}

/** The cursor: a line fading toward the baseline, and a dot with a ring and a soft halo. */
function ScrubCursor({ scrub, top, bottom }: { scrub: ScrubStore; top: number; bottom: number }) {
  const { theme } = useUnistyles();
  const { visible, x, y } = scrub;
  const lineStart = useDerivedValue(() => vec(x.get(), top));
  const lineEnd = useDerivedValue(() => vec(x.get(), bottom));
  const gradientStart = useDerivedValue(() => vec(x.get(), top));
  const gradientEnd = useDerivedValue(() => vec(x.get(), bottom));
  return (
    <Group opacity={visible}>
      <Line p1={lineStart} p2={lineEnd} strokeWidth={1}>
        <LinearGradient
          start={gradientStart}
          end={gradientEnd}
          colors={[theme.colors.textTertiary, `${theme.colors.textTertiary}00`]}
        />
      </Line>
      <Circle cx={x} cy={y} r={12} color={theme.colors.chartLine} opacity={0.2} />
      <Circle cx={x} cy={y} r={7} color={theme.colors.bg} />
      <Circle cx={x} cy={y} r={5} color={theme.colors.chartLine} />
    </Group>
  );
}

type LabelsProps = PriceChartProps & {
  positions: SharedValue<{ highX: number; highY: number; lowX: number; lowY: number }>;
  band: number;
  reduced: boolean;
};

/**
 * "H $188.02" above the highest point and "L $184.90" below the lowest, centered on them and kept
 * 16 points inside the chart. They hide while scrubbing, where the time chip takes the top band.
 */
function ExtremeLabels({ labels, positions, scrub, dimmed, band, reduced, rangeKey }: LabelsProps) {
  // A range switch fades the old labels out as the morph starts and the new ones in over its last
  // `duration.fast`, since text can't morph; the first labels show at once.
  return (
    <View
      style={styles.overlay}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <LayoutAnimationConfig skipEntering>
        <Animated.View
          key={rangeKey}
          style={StyleSheet.absoluteFill}
          entering={reduced ? LABELS_IN_REDUCED : LABELS_IN}
          exiting={reduced ? LABELS_OUT_REDUCED : LABELS_OUT}
        >
          <LabelPair
            labels={labels}
            positions={positions}
            scrub={scrub}
            dimmed={dimmed}
            band={band}
          />
        </Animated.View>
      </LayoutAnimationConfig>
    </View>
  );
}

/**
 * The two labels, placed from the chart's scale on the UI thread. Once a range switch unmounts
 * them, they hold where they were while they fade out.
 */
function LabelPair({
  labels,
  positions,
  scrub,
  dimmed,
  band,
}: Pick<LabelsProps, 'labels' | 'positions' | 'scrub' | 'dimmed' | 'band'>) {
  const { width } = useWindowDimensions();
  const highWidth = useSharedValue(0);
  const lowWidth = useSharedValue(0);
  // They dim with the line while a slow range loads, and brighten with its morph.
  const dim = useSharedValue(dimmed ? 0.35 : 1);
  useEffect(() => {
    dim.set(withTiming(dimmed ? 0.35 : 1, dimmed ? DIM : BRIGHTEN));
  }, [dimmed, dim]);
  const clampX = (x: number, w: number) => {
    'worklet';
    return Math.min(Math.max(x - w / 2, 16), width - 16 - w);
  };
  const highStyle = useAnimatedStyle(() => ({
    opacity: Number.isNaN(positions.get().highX) ? 0 : (1 - scrub.visible.get()) * dim.get(),
    transform: [
      { translateX: clampX(positions.get().highX || 0, highWidth.get()) },
      { translateY: (positions.get().highY || 0) - band },
    ],
  }));
  const lowStyle = useAnimatedStyle(() => ({
    opacity: Number.isNaN(positions.get().lowX) ? 0 : (1 - scrub.visible.get()) * dim.get(),
    transform: [
      { translateX: clampX(positions.get().lowX || 0, lowWidth.get()) },
      { translateY: (positions.get().lowY || 0) + 4 },
    ],
  }));
  return (
    <>
      <Animated.Text
        style={[styles.label, highStyle]}
        maxFontSizeMultiplier={CHART_TEXT_SCALE_CAP}
        onLayout={(event) => highWidth.set(event.nativeEvent.layout.width)}
      >
        {labels.high}
      </Animated.Text>
      <Animated.Text
        style={[styles.label, lowStyle]}
        maxFontSizeMultiplier={CHART_TEXT_SCALE_CAP}
        onLayout={(event) => lowWidth.set(event.nativeEvent.layout.width)}
      >
        {labels.low}
      </Animated.Text>
    </>
  );
}

/** The scrubbed point's time, in a small capsule centered on the cursor and kept inside the chart. */
function TimeChip({ scrub, band }: { scrub: ScrubStore; band: number }) {
  const { width } = useWindowDimensions();
  const current = useScrub(scrub);
  const chipWidth = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    opacity: scrub.visible.get(),
    transform: [
      {
        translateX: Math.min(
          Math.max(scrub.x.get() - chipWidth.get() / 2, 8),
          width - 8 - chipWidth.get(),
        ),
      },
    ],
  }));
  return (
    <View
      style={styles.overlay}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View
        style={[styles.chip(band), style]}
        onLayout={(event) => chipWidth.set(event.nativeEvent.layout.width)}
      >
        <Animated.Text style={styles.chipText} maxFontSizeMultiplier={CHART_TEXT_SCALE_CAP}>
          {current?.points[current.index]?.time ?? ' '}
        </Animated.Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  chart: (height: number) => ({ height, width: '100%' }),
  // The chart doesn't mirror in right-to-left layouts, so neither does what's laid over it.
  overlay: { ...StyleSheet.absoluteFill, direction: 'ltr' },
  dotCanvas: (width: number, height: number) => ({ width, height }),
  label: {
    ...theme.typography.chartLabel,
    color: theme.colors.textSecondary,
    position: 'absolute',
    start: 0,
    top: 0,
  },
  chip: (band: number) => ({
    position: 'absolute',
    start: 0,
    top: 0,
    height: band,
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 999,
    borderCurve: 'continuous',
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.separator,
  }),
  chipText: { ...theme.typography.chartLabel, color: theme.colors.textPrimary },
}));
