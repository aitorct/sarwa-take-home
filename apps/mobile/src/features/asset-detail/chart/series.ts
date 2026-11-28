// A range's points, as plan 007, Decision 5, assembles them: the fetched history without its last
// point, which is the price when it was fetched; on 1D, the 24-hour reference first and the live
// tail after the history; then the live price, so every range ends at it. A gap the 1D history
// doesn't cover holds the line where the gap began until the refetch lands.
//
// The body changes only with the history, the tail or the reference, so the screen keeps it, and
// its resampled and prepared forms, across ticks; a tick only moves the end.
import type { HistoryPoint, Range } from '@markets/contracts';

import type { Headline, Tail } from '@/core/realtime';

import type { ChartPoint } from './resample';

export type SeriesInput = {
  range: Range;
  history: readonly HistoryPoint[];
  /** The live points after the fetched series, used on 1D only. */
  tail?: Tail;
  /** The 24-hour reference, which starts the 1D line. */
  reference?: Pick<Headline, 'reference24h' | 'reference24hTs'>;
};

export type ChartSeries = {
  /** Every point but the last. */
  body: ChartPoint[];
  /** The line's end before any live price: the fetched price, or the held line's end. */
  end: ChartPoint;
  /** True while the line holds its end at a gap the history doesn't cover. */
  held: boolean;
};

function point(ts: number, price: string): ChartPoint {
  return { ts, price, value: Number(price) };
}

/** The range's points split into the body and the end, or undefined with no history yet. */
export function chartSeries({
  range,
  history,
  tail,
  reference,
}: SeriesInput): ChartSeries | undefined {
  const fetched = history.at(-1);
  if (!fetched) return undefined;

  const points: ChartPoint[] = [];
  let last = -Infinity;
  const add = (ts: number, price: string) => {
    // Points move forward in time, and on 1D start after the 24-hour reference.
    if (ts <= last) return;
    points.push(point(ts, price));
    last = ts;
  };

  const oneDay = range === '1D';
  if (oneDay && reference) add(reference.reference24hTs, reference.reference24h);
  for (const item of history.slice(0, -1)) add(item.ts, item.price);

  const gapAt = oneDay ? tail?.gapAt : undefined;
  if (gapAt !== undefined && gapAt >= fetched.ts) {
    // The live line has a gap the history doesn't cover: hold the line at the price it had when
    // the gap began, and draw no live point until the refetch covers it.
    add(fetched.ts, fetched.price);
    for (const item of tail?.points ?? []) if (item.ts <= gapAt) add(item.ts, item.price);
    const end = points.pop() ?? point(fetched.ts, fetched.price);
    return { body: points, end, held: true };
  }

  if (oneDay) for (const item of tail?.points ?? []) add(item.ts, item.price);
  return { body: points, end: point(Math.max(fetched.ts, last + 1), fetched.price), held: false };
}

/**
 * The line's end with the live price, which replaces the fetched one at the later of their times,
 * so the line never runs backward. A held line keeps its end.
 */
export function liveEnd(
  series: ChartSeries,
  live: Pick<Headline, 'price' | 'changedAt'> | undefined,
): ChartPoint {
  if (series.held || !live) return series.end;
  return point(Math.max(live.changedAt, series.end.ts), live.price);
}
