// A sparkline's points, as plans 004 and 005 handed off and plan 006, Decision 5, decides: the
// 24-hour reference, the list's fetched points after it, the live tail after those, then the live
// price. Prices stay decimal strings until here; the line needs plain numbers only to draw.
import type { SampledSeries } from '@markets/contracts';

import type { Headline, TailPoint } from '@/core/realtime';

export type SparkPoint = { ts: number; value: number };

type Live = Pick<Headline, 'price' | 'changedAt' | 'reference24h' | 'reference24hTs'>;

export function sparklineSeries(
  series: SampledSeries,
  tail: readonly TailPoint[],
  live: Live,
): SparkPoint[] {
  const points: SparkPoint[] = [{ ts: live.reference24hTs, value: Number(live.reference24h) }];
  let last = live.reference24hTs;
  const add = (ts: number, price: string) => {
    // Points at or before the reference fall outside the 24-hour window, which trims the line
    // when the reference moves; points must also move forward in time.
    if (ts <= last) return;
    points.push({ ts, value: Number(price) });
    last = ts;
  };

  series.points.forEach((price, index) => add(series.start + index * series.step, price));
  for (const point of tail) add(point.ts, point.price);

  // The line ends at the live price. A price that last changed before the last point is that
  // point's price, so the last point takes it rather than adding one that goes back in time.
  if (live.changedAt > last) {
    points.push({ ts: live.changedAt, value: Number(live.price) });
  } else {
    points[points.length - 1] = { ts: last, value: Number(live.price) };
  }
  return points;
}
