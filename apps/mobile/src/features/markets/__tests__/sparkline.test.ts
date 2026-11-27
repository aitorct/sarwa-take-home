import type { SampledSeries } from '@markets/contracts';

import { drawSparkline, type PathSink, type SparkFrame } from '../sparkline/path';
import { sparklineSeries, type SparkPoint } from '../sparkline/series';

const MINUTE = 60_000;
const REFERENCE_TS = 1_000 * MINUTE;

/** A list series of `prices`, one every 20 minutes from `start`. */
function series(prices: readonly string[], start = REFERENCE_TS + 20 * MINUTE): SampledSeries {
  return { start, step: 20 * MINUTE, points: [...prices] };
}

function live(price: string, changedAt: number, reference = '100.00') {
  return { price, changedAt, reference24h: reference, reference24hTs: REFERENCE_TS };
}

describe('sparklineSeries', () => {
  it('starts at the reference, then the fetched points, the tail and the live price', () => {
    const points = sparklineSeries(
      series(['101.00', '102.00']),
      [{ ts: REFERENCE_TS + 50 * MINUTE, price: '103.00' }],
      live('104.00', REFERENCE_TS + 55 * MINUTE),
    );
    expect(points).toEqual([
      { ts: REFERENCE_TS, value: 100 },
      { ts: REFERENCE_TS + 20 * MINUTE, value: 101 },
      { ts: REFERENCE_TS + 40 * MINUTE, value: 102 },
      { ts: REFERENCE_TS + 50 * MINUTE, value: 103 },
      { ts: REFERENCE_TS + 55 * MINUTE, value: 104 },
    ]);
  });

  it('trims fetched points at or before the reference, as when the reference moves', () => {
    const points = sparklineSeries(
      series(['99.00', '99.50', '101.00'], REFERENCE_TS - 20 * MINUTE),
      [],
      live('101.50', REFERENCE_TS + 30 * MINUTE),
    );
    // The first point is before the reference and the second at it.
    expect(points.map((point) => point.value)).toEqual([100, 101, 101.5]);
  });

  it('keeps only the tail after the last fetched point', () => {
    const points = sparklineSeries(
      series(['101.00', '102.00']),
      [
        { ts: REFERENCE_TS + 30 * MINUTE, price: '150.00' },
        { ts: REFERENCE_TS + 40 * MINUTE, price: '150.00' },
        { ts: REFERENCE_TS + 45 * MINUTE, price: '102.50' },
      ],
      live('102.60', REFERENCE_TS + 46 * MINUTE),
    );
    expect(points.map((point) => point.value)).toEqual([100, 101, 102, 102.5, 102.6]);
  });

  it('places the live price at its last change, or at the last point when that is later', () => {
    const changed = sparklineSeries(
      series(['101.00']),
      [],
      live('101.20', REFERENCE_TS + 25 * MINUTE),
    );
    expect(changed.at(-1)).toEqual({ ts: REFERENCE_TS + 25 * MINUTE, value: 101.2 });

    // A price that last changed before the last point is that point's price, so the line never
    // runs back in time: the last point takes it.
    const earlier = sparklineSeries(
      series(['101.00']),
      [],
      live('101.20', REFERENCE_TS + 10 * MINUTE),
    );
    expect(earlier).toEqual([
      { ts: REFERENCE_TS, value: 100 },
      { ts: REFERENCE_TS + 20 * MINUTE, value: 101.2 },
    ]);
  });

  it('draws a single point when nothing follows the reference', () => {
    const points = sparklineSeries(series([]), [], live('100.00', REFERENCE_TS));
    expect(points).toEqual([{ ts: REFERENCE_TS, value: 100 }]);
  });

  it('reads four-decimal prices', () => {
    const points = sparklineSeries(
      series(['0.1235']),
      [],
      live('0.1236', REFERENCE_TS + 30 * MINUTE, '0.1234'),
    );
    expect(points.map((point) => point.value)).toEqual([0.1234, 0.1235, 0.1236]);
  });
});

const FRAME: SparkFrame = { width: 46, height: 24, inset: 0.8 };

/** A path sink that records every coordinate d3-shape writes. */
function record(points: readonly SparkPoint[]) {
  const calls: { kind: string; xs: number[]; ys: number[] }[] = [];
  const sink: PathSink = {
    moveTo: (x, y) => calls.push({ kind: 'moveTo', xs: [x], ys: [y] }),
    lineTo: (x, y) => calls.push({ kind: 'lineTo', xs: [x], ys: [y] }),
    bezierCurveTo: (x1, y1, x2, y2, x, y) =>
      calls.push({ kind: 'bezierCurveTo', xs: [x1, x2, x], ys: [y1, y2, y] }),
    closePath: () => calls.push({ kind: 'closePath', xs: [], ys: [] }),
  };
  drawSparkline(points, FRAME, sink);
  return calls;
}

function point(minutes: number, value: number): SparkPoint {
  return { ts: REFERENCE_TS + minutes * MINUTE, value };
}

describe('drawSparkline', () => {
  it('runs from the inset start to the inset end, with the low at the bottom and the high at the top', () => {
    const calls = record([point(0, 100), point(20, 104), point(40, 98), point(60, 101)]);
    expect(calls[0]).toEqual({ kind: 'moveTo', xs: [0.8], ys: [expect.any(Number)] });
    const ends = calls.map((call) => ({ x: call.xs.at(-1), y: call.ys.at(-1) }));
    expect(ends.at(-1)?.x).toBeCloseTo(45.2);
    // 104 is the high and 98 the low.
    expect(ends[1]?.y).toBeCloseTo(0.8);
    expect(ends[2]?.y).toBeCloseTo(23.2);
  });

  it('never leaves the line’s own range, control points included', () => {
    // A sharp spike and a drop, where a plain cubic curve would overshoot.
    const calls = record([
      point(0, 100),
      point(20, 100.1),
      point(40, 108),
      point(60, 108.1),
      point(80, 92),
      point(100, 92.2),
      point(120, 100),
    ]);
    const xs = calls.flatMap((call) => call.xs);
    const ys = calls.flatMap((call) => call.ys);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0.8);
    expect(Math.max(...xs)).toBeLessThanOrEqual(45.2 + 1e-9);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0.8 - 1e-9);
    expect(Math.max(...ys)).toBeLessThanOrEqual(23.2 + 1e-9);
  });

  it('draws a flat line through the middle', () => {
    const calls = record([point(0, 100), point(20, 100), point(40, 100)]);
    for (const y of calls.flatMap((call) => call.ys)) expect(y).toBeCloseTo(12);
  });

  it('draws a single point at the end, in the middle', () => {
    const calls = record([point(0, 100)]);
    expect(calls[0]?.kind).toBe('moveTo');
    expect(calls[0]?.xs[0]).toBeCloseTo(45.2);
    for (const y of calls.flatMap((call) => call.ys)) expect(y).toBeCloseTo(12);
  });

  it('draws nothing for no points', () => {
    expect(record([])).toEqual([]);
  });
});
