// Each point's text, prepared when a range's series changes, so a scrub only picks an index
// (plan 007, Decision 8; docs/design/motion.md, section 4.6). The change and percent come from the
// header's own formula on the exact price strings, measured from the range's first point.
import type { Range } from '@markets/contracts';

import { change, changeRatio } from '@/lib/decimal';
import {
  formatChange,
  formatChartTime,
  formatPercent,
  formatPrice,
  type ChartTimeGranularity,
  type FormattingLocale,
  type Tone,
} from '@/lib/format';

import type { ChartPoint } from './resample';

export type PreparedPoint = Readonly<{
  /** The exact price string, for the rolling digits' parts. */
  raw: string;
  /** The price, such as "$186.20". */
  price: string;
  /** The change from the range's first point with its sign, such as "+$1.09". */
  change: string;
  /** The percent change with its sign, such as "+0.59%", or "" with a zero first price. */
  percent: string;
  /** The percent without its sign, for spoken text, whose words say the direction. */
  spokenPercent: string;
  /** The tone of the formatted percent, so "+$0.01 (0.00%)" is neutral. */
  tone: Tone;
  /** The point's time, as precise as its range: "2:31 PM" for 1D, "Nov 2025" for 5Y. */
  time: string;
}>;

export type PrepareOptions = {
  range: Range;
  /** The asset's number of decimals. */
  precision: number;
  locale: FormattingLocale;
  hour12: boolean | undefined;
  timeZone: string | undefined;
};

/** How precisely each range reads a point's time, as ux-foundations.md, section 3, lists it. */
export const TIME_GRANULARITY: Record<Range, ChartTimeGranularity> = {
  '1D': 'time',
  '1W': 'weekdayTime',
  '1M': 'date',
  '3M': 'date',
  '1Y': 'monthYear',
  '5Y': 'monthYear',
};

/** One point's text, measured from `base`, the range's first price. */
export function preparePoint(
  point: ChartPoint,
  base: string,
  { range, precision, locale, hour12, timeZone }: PrepareOptions,
): PreparedPoint {
  const ratio = changeRatio(point.price, base);
  const percent = ratio === undefined ? undefined : formatPercent(ratio, { locale });
  return {
    raw: point.price,
    price: formatPrice(point.price, { locale, precision }),
    change: formatChange(change(point.price, base), { locale, precision }).text,
    percent: percent?.text ?? '',
    spokenPercent: ratio === undefined ? '' : formatPercent(ratio, { locale, signed: false }).text,
    tone: percent?.tone ?? 'neutral',
    time: formatChartTime(point.ts, TIME_GRANULARITY[range], { locale, hour12, timeZone }),
  };
}

/** Every point's text, indexed like `points`, measured from the first point. */
export function preparePoints(
  points: readonly ChartPoint[],
  options: PrepareOptions,
): PreparedPoint[] {
  const base = points[0]?.price;
  if (base === undefined) return [];
  return points.map((point) => preparePoint(point, base, options));
}

/** How long one frame's slice of preparation may run, so the JavaScript thread keeps its frames. */
export const PREPARE_SLICE_MS = 8;

/**
 * Every point's text, as `preparePoints` gives it, prepared over as many frames as it takes, each
 * slice stopping once it has run for `sliceMs` (plan 007, check 9: one range took 41 to 70 ms on
 * the Android release build). Calls `done` with all of them; the returned function cancels.
 */
export function preparePointsInFrames(
  points: readonly ChartPoint[],
  options: PrepareOptions,
  done: (prepared: PreparedPoint[]) => void,
  sliceMs = PREPARE_SLICE_MS,
): () => void {
  const base = points[0]?.price;
  const prepared: PreparedPoint[] = [];
  let frame = 0;
  const slice = () => {
    if (base === undefined) return done([]);
    const start = performance.now();
    do {
      prepared.push(preparePoint(points[prepared.length]!, base, options));
    } while (prepared.length < points.length && performance.now() - start < sliceMs);
    if (prepared.length < points.length) frame = requestAnimationFrame(slice);
    else done(prepared);
  };
  frame = requestAnimationFrame(slice);
  return () => cancelAnimationFrame(frame);
}
