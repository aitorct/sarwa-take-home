// A range's points, as plan 007, Decision 5, assembles them: the fetched history, whose last point
// is the price when it was fetched, and on 1D the 24-hour reference first and the tail's 5-minute
// points after the history. The chart is still: live ticks never move it, so it changes only when
// the history, the tail or the reference does, and the header carries the live price. A gap the 1D
// history doesn't cover holds the line where the gap began until the refetch lands.
//
// The screen keeps the body, and its resampled and prepared forms, until one of those changes.
import type { HistoryPoint, Range } from '@markets/contracts';

import type { Headline, Tail } from '@/core/realtime';

import type { ChartPoint } from './resample';

export type SeriesInput = {
  range: Range;
  history: readonly HistoryPoint[];
  /** The 5-minute points the stream adds after the fetched series, used on 1D only. */
  tail?: Tail;
  /** The 24-hour reference, which starts the 1D line. */
  reference?: Pick<Headline, 'reference24h' | 'reference24hTs'>;
};

export type ChartSeries = {
  /** Every point but the last. */
  body: ChartPoint[];
  /** The line's end: the range's latest point, or the held line's end. */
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
  for (const item of history) add(item.ts, item.price);

  // On 1D the tail extends the line, up to a gap the history doesn't cover, where the line holds
  // at the price it had when the gap began until the refetch covers it.
  const gapAt = oneDay ? tail?.gapAt : undefined;
  const held = gapAt !== undefined && gapAt >= fetched.ts;
  if (oneDay) {
    for (const item of tail?.points ?? []) if (!held || item.ts <= gapAt) add(item.ts, item.price);
  }
  const end = points.pop() ?? point(fetched.ts, fetched.price);
  return { body: points, end, held };
}
