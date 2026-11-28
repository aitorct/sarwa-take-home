import type { HistoryPoint } from '@markets/contracts';

import type { Tail } from '@/core/realtime';

import { chartSeries, type ChartSeries } from '../chart/series';

const MIN = 60_000;
const T0 = 1_795_768_800_000;

// A 1D history as the server sends it: the reference at T0, grid points every 5 minutes, and the
// price when it was fetched, off the grid.
const history: HistoryPoint[] = [
  { ts: T0, price: '100.00' },
  { ts: T0 + 5 * MIN, price: '101.00' },
  { ts: T0 + 10 * MIN, price: '102.00' },
  { ts: T0 + 12 * MIN, price: '102.50' },
];

const reference = { reference24h: '100.00', reference24hTs: T0 };

const noTail: Tail = { points: [], gapAt: undefined };

function prices(series: ChartSeries | undefined) {
  return series ? [...series.body, series.end].map((point) => point.price) : undefined;
}

describe('chartSeries', () => {
  it('is undefined before any history', () => {
    expect(chartSeries({ range: '1D', history: [], tail: noTail, reference })).toBeUndefined();
  });

  it('ends at the price when the history was fetched', () => {
    const series = chartSeries({ range: '1D', history, tail: noTail, reference });
    expect(prices(series)).toEqual(['100.00', '101.00', '102.00', '102.50']);
    expect(series?.end).toEqual({ ts: T0 + 12 * MIN, price: '102.50', value: 102.5 });
    expect(series?.held).toBe(false);
  });

  it('extends 1D, and only 1D, with the tail’s points after the fetch', () => {
    const tail: Tail = {
      points: [
        { ts: T0 + 10 * MIN, price: '102.00' },
        { ts: T0 + 15 * MIN, price: '102.80' },
      ],
      gapAt: undefined,
    };
    const oneDay = chartSeries({ range: '1D', history, tail, reference });
    expect(prices(oneDay)).toEqual(['100.00', '101.00', '102.00', '102.50', '102.80']);
    expect(oneDay?.end.ts).toBe(T0 + 15 * MIN);
    expect(prices(chartSeries({ range: '1W', history, tail, reference }))).toEqual([
      '100.00',
      '101.00',
      '102.00',
      '102.50',
    ]);
  });

  it('starts 1D at a reference that moved, dropping the points before it', () => {
    const moved = { reference24h: '101.20', reference24hTs: T0 + 5 * MIN };
    expect(prices(chartSeries({ range: '1D', history, tail: noTail, reference: moved }))).toEqual([
      '101.20',
      '102.00',
      '102.50',
    ]);
  });

  it('holds the 1D line at a gap its history does not cover', () => {
    const tail: Tail = {
      points: [
        { ts: T0 + 15 * MIN, price: '102.70' },
        { ts: T0 + 20 * MIN, price: '103.10' },
      ],
      gapAt: T0 + 18 * MIN,
    };
    const series = chartSeries({ range: '1D', history, tail, reference });
    expect(prices(series)).toEqual(['100.00', '101.00', '102.00', '102.50', '102.70']);
    expect(series?.held).toBe(true);
  });

  it('draws the whole tail once the history covers the gap', () => {
    const tail: Tail = { points: [{ ts: T0 + 15 * MIN, price: '102.70' }], gapAt: T0 + 11 * MIN };
    const series = chartSeries({ range: '1D', history, tail, reference });
    expect(series?.held).toBe(false);
    expect(series?.end.price).toBe('102.70');
  });

  it('keeps four-decimal prices exact', () => {
    const small: HistoryPoint[] = [
      { ts: T0, price: '0.1200' },
      { ts: T0 + 5 * MIN, price: '0.1234' },
    ];
    expect(prices(chartSeries({ range: '1M', history: small }))).toEqual(['0.1200', '0.1234']);
  });

  it('draws a single point as its end', () => {
    const series = chartSeries({ range: '1Y', history: [{ ts: T0, price: '100.00' }] });
    expect(series?.body).toEqual([]);
    expect(series?.end.price).toBe('100.00');
  });
});
