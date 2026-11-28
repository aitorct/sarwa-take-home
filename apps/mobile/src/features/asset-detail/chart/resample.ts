// Every range is drawn with the same number of points, so Skia can interpolate one range's path
// into another's for the morph (plan 007, Decision 3). Thinning keeps the first and last points
// and the true high and low, so the chart, its labels and the boundary haptic agree.
import { midpoint } from '@/lib/decimal';

/** A point the chart draws: its time, its exact price, and the price as a number for drawing. */
export type ChartPoint = Readonly<{ ts: number; price: string; value: number }>;

/** The number of points every range's line is drawn with: under every range's grid count. */
export const CHART_POINTS = 240;

/**
 * `count` indices into a series of `length`, in order: evenly spaced, always the first and the
 * last, and every index in `keep`, each taking the place of the nearest evenly spaced one. With
 * `length` at most `count`, every index.
 */
export function pickIndices(length: number, count: number, keep: readonly number[] = []): number[] {
  if (length <= 0 || count <= 0) return [];
  if (length <= count) return Array.from({ length }, (_, index) => index);
  if (count === 1) return [length - 1];

  // The step is over 1, so rounding keeps the indices strictly increasing.
  const step = (length - 1) / (count - 1);
  const indices = Array.from({ length: count }, (_, k) => Math.round(k * step));
  const locked = new Set([0, count - 1]);

  for (const index of [...new Set(keep)].sort((a, b) => a - b)) {
    if (index <= 0 || index >= length - 1 || indices.includes(index)) continue;
    let best = -1;
    for (let k = 1; k < count - 1; k++) {
      if (locked.has(k)) continue;
      if (best === -1 || Math.abs(indices[k]! - index) < Math.abs(indices[best]! - index)) best = k;
    }
    if (best === -1) break;
    indices[best] = index;
    locked.add(best);
  }
  return indices.sort((a, b) => a - b);
}

/** The indices of the first highest and the first lowest value. */
export function extremes(points: readonly ChartPoint[]): { high: number; low: number } {
  let high = 0;
  let low = 0;
  points.forEach((point, index) => {
    if (point.value > points[high]!.value) high = index;
    if (point.value < points[low]!.value) low = index;
  });
  return { high, low };
}

/**
 * Exactly `count` points from `points`, in time order. A longer series keeps its first and last
 * points, its first high and its first low, and evenly spaced points between them. A shorter one,
 * which no real range is, gains points halfway along its longest gaps, so its line keeps its
 * shape. A single point is repeated a millisecond apart, so it draws flat across.
 */
export function resample(points: readonly ChartPoint[], count: number): ChartPoint[] {
  if (points.length === 0 || count <= 0) return [];
  if (points.length === 1) {
    const only = points[0]!;
    return Array.from({ length: count }, (_, index) => ({
      ...only,
      ts: only.ts - count + 1 + index,
    }));
  }
  if (points.length >= count) {
    const { high, low } = extremes(points);
    return pickIndices(points.length, count, [high, low]).map((index) => points[index]!);
  }

  const filled = [...points];
  while (filled.length < count) {
    let widest = 0;
    for (let index = 1; index < filled.length - 1; index++) {
      const gap = filled[index + 1]!.ts - filled[index]!.ts;
      if (gap > filled[widest + 1]!.ts - filled[widest]!.ts) widest = index;
    }
    const before = filled[widest]!;
    const after = filled[widest + 1]!;
    const price = midpoint(before.price, after.price);
    filled.splice(widest + 1, 0, {
      ts: before.ts + (after.ts - before.ts) / 2,
      price,
      value: Number(price),
    });
  }
  return filled;
}
