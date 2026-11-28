// Each range's series, resampled body and prepared text, kept for as long as the query cache keeps
// the range's history, so switching back to a range neither resamples nor prepares it again (plan
// 007, Decision 8). Entries hang by identity off objects the app never changes: a refetched
// history, a new tail or a moved 24-hour reference makes new ones, and the old ones go with their
// history.
import type { HistoryPoint } from '@markets/contracts';

import type { PreparedPoint } from './prepare';
import { CHART_POINTS, resample, type ChartPoint } from './resample';
import { chartSeries, type ChartSeries, type SeriesInput } from './series';

const seriesByHistory = new WeakMap<
  readonly HistoryPoint[],
  { input: SeriesInput; series: ChartSeries | undefined }
>();
const bodies = new WeakMap<ChartSeries, ChartPoint[]>();
const texts = new WeakMap<readonly ChartPoint[], Map<string, PreparedPoint[]>>();

function sameInput(a: SeriesInput, b: SeriesInput): boolean {
  return (
    a.range === b.range &&
    a.tail === b.tail &&
    a.reference?.reference24h === b.reference?.reference24h &&
    a.reference?.reference24hTs === b.reference?.reference24hTs
  );
}

/** The range's series: the same object for the same history, tail and reference. */
export function keptSeries(input: SeriesInput): ChartSeries | undefined {
  const kept = seriesByHistory.get(input.history);
  if (kept && sameInput(kept.input, input)) return kept.series;
  const series = chartSeries(input);
  seriesByHistory.set(input.history, { input, series });
  return series;
}

/** The series' body resampled to every point but the live end's, once per series. */
export function keptBody(series: ChartSeries): ChartPoint[] {
  const kept = bodies.get(series);
  if (kept) return kept;
  const body = resample(series.body, CHART_POINTS - 1);
  bodies.set(series, body);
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
