import { CHART_POINTS, extremes, pickIndices, resample, type ChartPoint } from '../chart/resample';

const STEP = 300_000;

function series(prices: readonly number[], start = 1_795_768_800_000): ChartPoint[] {
  return prices.map((value, index) => ({
    ts: start + index * STEP,
    price: value.toFixed(2),
    value: Number(value.toFixed(2)),
  }));
}

// A wave with its high at index 137 and its low at index 211, like a day of prices.
function wave(length: number): ChartPoint[] {
  return series(
    Array.from({ length }, (_, index) => {
      if (index === 137) return 300;
      if (index === 211) return 100;
      return 200 + 10 * Math.sin(index / 9);
    }),
  );
}

describe('pickIndices', () => {
  it('spaces the indices evenly and keeps the first and the last', () => {
    expect(pickIndices(11, 6)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(pickIndices(289, 240)[0]).toBe(0);
    expect(pickIndices(289, 240).at(-1)).toBe(288);
  });

  it('returns every index when the series is no longer than the count', () => {
    expect(pickIndices(4, 6)).toEqual([0, 1, 2, 3]);
    expect(pickIndices(0, 6)).toEqual([]);
  });

  it('gives each kept index the place of the nearest one, staying in order', () => {
    expect(pickIndices(11, 6, [3])).toEqual([0, 3, 4, 6, 8, 10]);
    expect(pickIndices(11, 6, [5, 7])).toEqual([0, 2, 5, 7, 8, 10]);
  });

  it('keeps an index that is already picked as it is', () => {
    expect(pickIndices(11, 6, [4])).toEqual([0, 2, 4, 6, 8, 10]);
  });

  it('returns strictly increasing indices for every real range length', () => {
    for (const length of [289, 292, 337, 338, 361, 366, 261]) {
      const indices = pickIndices(length, CHART_POINTS, [17, length - 5]);
      expect(indices).toHaveLength(CHART_POINTS);
      for (let k = 1; k < indices.length; k++) expect(indices[k]!).toBeGreaterThan(indices[k - 1]!);
    }
  });
});

describe('extremes', () => {
  it('finds the first occurrence of the high and of the low', () => {
    expect(extremes(series([2, 5, 1, 5, 1]))).toEqual({ high: 1, low: 2 });
  });
});

describe('resample', () => {
  it('returns exactly the count, in time order', () => {
    const points = resample(wave(292), CHART_POINTS);
    expect(points).toHaveLength(CHART_POINTS);
    for (let k = 1; k < points.length; k++)
      expect(points[k]!.ts).toBeGreaterThan(points[k - 1]!.ts);
  });

  it('keeps the first and last points, and the high and low with their exact prices', () => {
    const source = wave(292);
    const points = resample(source, CHART_POINTS);
    expect(points[0]).toBe(source[0]);
    expect(points.at(-1)).toBe(source.at(-1));
    expect(points.map((point) => point.price)).toContain('300.00');
    expect(points.map((point) => point.price)).toContain('100.00');
  });

  it('keeps the first of tied highs', () => {
    const source = series(Array.from({ length: 400 }, (_, index) => (index % 50 === 7 ? 9 : 1)));
    const points = resample(source, CHART_POINTS);
    expect(points).toContain(source[7]);
  });

  it('gives the same points for the same input', () => {
    expect(resample(wave(361), CHART_POINTS)).toEqual(resample(wave(361), CHART_POINTS));
  });

  it('keeps a flat series flat', () => {
    const points = resample(series(Array.from({ length: 300 }, () => 50)), CHART_POINTS);
    expect(new Set(points.map((point) => point.price))).toEqual(new Set(['50.00']));
  });

  it('fills a short series halfway along its longest gaps, with exact prices', () => {
    const source: ChartPoint[] = [
      { ts: 0, price: '100.00', value: 100 },
      { ts: 10, price: '100.01', value: 100.01 },
      { ts: 40, price: '103.00', value: 103 },
    ];
    const points = resample(source, 5);
    expect(points.map((point) => point.ts)).toEqual([0, 10, 17.5, 25, 40]);
    expect(points.map((point) => point.price)).toEqual([
      '100.00',
      '100.01',
      '100.76',
      '101.51',
      '103.00',
    ]);
  });

  it('repeats a single point a millisecond apart, so it draws flat', () => {
    const points = resample(series([42]), 4);
    expect(points.map((point) => point.price)).toEqual(['42.00', '42.00', '42.00', '42.00']);
    expect(points.at(-1)!.ts - points[0]!.ts).toBe(3);
  });
});
