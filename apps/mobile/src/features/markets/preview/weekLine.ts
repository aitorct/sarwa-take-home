// The week the iOS long-press preview draws, as plan 008, Decision 7, describes: the 1W history with
// the live price after its last point, so the line ends where the price is, and the change from the
// week's first point to the live price, so the number and the line always agree.
import type { HistoryPoint } from '@markets/contracts';

import type { Headline } from '@/core/realtime';
import { changeRatio } from '@/lib/decimal';

import type { SparkPoint } from '../sparkline/series';

type Live = Pick<Headline, 'price' | 'changedAt'>;

export type Week = {
  points: SparkPoint[];
  /** The change from the week's first point to the live price, as a ratio; undefined at a zero start. */
  ratio: string | undefined;
};

export function weekLine(history: readonly HistoryPoint[], live: Live): Week | undefined {
  const first = history[0];
  const last = history[history.length - 1];
  if (!first || !last) return undefined;
  const points: SparkPoint[] = history.map((point) => ({
    ts: point.ts,
    value: Number(point.price),
  }));
  // A price that last changed before the last point is that point's price, so the last point takes
  // it rather than adding one that goes back in time.
  if (live.changedAt > last.ts) points.push({ ts: live.changedAt, value: Number(live.price) });
  else points[points.length - 1] = { ts: last.ts, value: Number(live.price) };
  return { points, ratio: changeRatio(live.price, first.price) };
}
