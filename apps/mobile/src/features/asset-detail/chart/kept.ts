// Each range's series, resampled body and prepared text, kept for as long as the query cache keeps
// the range's history, so switching back to a range neither resamples nor prepares it again (plan
// 007, Decision 8). Entries hang by identity off objects the app never changes: a refetched
// history, a new tail or a moved 24-hour reference makes new ones, and the old ones go with their
// history. A refetch always brings a new history, since its last point is the price when it was
// fetched, so a body with the same points as the range's last one is reused, and identical data
// never cross-fades.
import type { HistoryPoint } from '@markets/contracts';

import type { PreparedPoint } from './prepare';
import { CHART_POINTS, resample, type ChartPoint } from './resample';
import { chartSeries, type ChartSeries, type SeriesInput } from './series';

const seriesByHistory = new WeakMap<
  readonly HistoryPoint[],
  { input: SeriesInput; series: ChartSeries | undefined }
>();
const bodies = new WeakMap<readonly ChartPoint[], ChartPoint[]>();
/** Each stock's latest body per range, so a refetch with the same points reuses it. */
const latestBodies = new Map<string, ChartPoint[]>();

function samePoints(a: readonly ChartPoint[], b: readonly ChartPoint[]): boolean {
  if (a.length !== b.length) return false;
  for (let index = 0; index < a.length; index += 1) {
    if (a[index]!.ts !== b[index]!.ts || a[index]!.price !== b[index]!.price) return false;
  }
  return true;
}
const texts = new WeakMap<readonly ChartPoint[], Map<string, PreparedPoint[]>>();

function sameInput(a: SeriesInput, b: SeriesInput): boolean {
  return (
    a.range === b.range &&
    a.tail === b.tail &&
    a.reference?.reference24h === b.reference?.reference24h &&
    a.reference?.reference24hTs === b.reference?.reference24hTs
  );
}

/**
 * The range's series: the same object for the same history, tail and reference. `owner` names the
 * stock, so one stock's refetch is never compared with another's body.
 */
export function keptSeries(input: SeriesInput, owner: string): ChartSeries | undefined {
  const kept = seriesByHistory.get(input.history);
  if (kept && sameInput(kept.input, input)) return kept.series;
  let series = chartSeries(input);
  if (series) {
    const key = `${owner}|${input.range}`;
    const latest = latestBodies.get(key);
    if (latest && samePoints(latest, series.body)) series = { ...series, body: latest };
    else latestBodies.set(key, series.body);
  }
  seriesByHistory.set(input.history, { input, series });
  return series;
}

/** The series' body resampled to every point but the live end's, once per body. */
export function keptBody(series: ChartSeries): ChartPoint[] {
  const kept = bodies.get(series.body);
  if (kept) return kept;
  const body = resample(series.body, CHART_POINTS - 1);
  bodies.set(series.body, body);
  return body;
}

/** The body's prepared text for the formatting options `key`, if it was prepared. */
export function keptText(body: readonly ChartPoint[], key: string): PreparedPoint[] | undefined {
  return texts.get(body)?.get(key);
}

/** Keeps the body's prepared text for the formatting options `key`. */
export function keepText(body: readonly ChartPoint[], key: string, points: PreparedPoint[]): void {
  const byKey = texts.get(body) ?? new Map<string, PreparedPoint[]>();
  byKey.set(key, points);
  texts.set(body, byKey);
}
