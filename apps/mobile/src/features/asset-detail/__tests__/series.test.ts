import type { HistoryPoint } from '@markets/contracts';

import type { Tail } from '@/core/realtime';

import { chartSeries, liveEnd, type SeriesInput } from '../chart/series';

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

const live = {
  price: '103.00',
  changedAt: T0 + 13 * MIN,
  reference24h: '100.00',
  reference24hTs: T0,
};

const noTail: Tail = { points: [], gapAt: undefined };

type Live = typeof live;

/** The series with the live price at its end, as the screen draws it. */
function drawn({ live: quote, ...input }: Omit<SeriesInput, 'reference'> & { live?: Live }) {
  const series = chartSeries({ ...input, reference: quote });
  if (!series) return undefined;
  return { ...series, end: liveEnd(series, quote) };
}

function prices(series: ReturnType<typeof drawn>) {
  return series ? [...series.body, series.end].map((point) => point.price) : undefined;
}

describe('chartSeries', () => {
  it('is undefined before any history', () => {
    expect(drawn({ range: '1D', history: [], tail: noTail, live })).toBeUndefined();
  });

  it('ends at the live price, which replaces the price when the history was fetched', () => {
    const series = drawn({ range: '1D', history, tail: noTail, live });
    expect(prices(series)).toEqual(['100.00', '101.00', '102.00', '103.00']);
    expect(series?.end).toEqual({ ts: T0 + 13 * MIN, price: '103.00', value: 103 });
    expect(series?.held).toBe(false);
  });

  it('places a live price that last changed before the fetch at the fetch time', () => {
    const series = drawn({
      range: '1W',
      history,
      live: { ...live, changedAt: T0 + 11 * MIN },
    });
    expect(series?.end.ts).toBe(T0 + 12 * MIN);
  });

  it('draws the tail after the history on 1D only', () => {
    const tail: Tail = {
      points: [
        { ts: T0 + 10 * MIN, price: '102.00' },
        { ts: T0 + 15 * MIN, price: '102.80' },
      ],
      gapAt: undefined,
    };
    const later = { ...live, changedAt: T0 + 16 * MIN };
    expect(prices(drawn({ range: '1D', history, tail, live: later }))).toEqual([
      '100.00',
      '101.00',
      '102.00',
      '102.80',
      '103.00',
    ]);
    expect(prices(drawn({ range: '1W', history, tail, live: later }))).toEqual([
      '100.00',
      '101.00',
      '102.00',
      '103.00',
    ]);
  });

  it('starts 1D at a reference that moved, dropping the points before it', () => {
    const moved = { ...live, reference24h: '101.20', reference24hTs: T0 + 5 * MIN };
    expect(prices(drawn({ range: '1D', history, tail: noTail, live: moved }))).toEqual([
      '101.20',
      '102.00',
      '103.00',
    ]);
  });

  it('holds the 1D line at a gap its history does not cover', () => {
    const tail: Tail = { points: [{ ts: T0 + 15 * MIN, price: '102.70' }], gapAt: T0 + 18 * MIN };
    const series = drawn({
      range: '1D',
      history,
      tail,
      live: { ...live, changedAt: T0 + 40 * MIN, price: '110.00' },
    });
    expect(prices(series)).toEqual(['100.00', '101.00', '102.00', '102.50', '102.70']);
    expect(series?.held).toBe(true);
  });

  it('draws through to the live price once the history covers the gap', () => {
    const tail: Tail = { points: [], gapAt: T0 + 11 * MIN };
    const series = drawn({ range: '1D', history, tail, live });
    expect(series?.held).toBe(false);
    expect(series?.end.price).toBe('103.00');
  });

  it('keeps four-decimal prices exact', () => {
    const small: HistoryPoint[] = [
      { ts: T0, price: '0.1200' },
      { ts: T0 + 5 * MIN, price: '0.1234' },
    ];
    const series = drawn({
      range: '1M',
      history: small,
      live: { ...live, price: '0.1250', reference24h: '0.1200' },
    });
    expect(prices(series)).toEqual(['0.1200', '0.1250']);
  });

  it('ends at the fetched price before any live quote', () => {
    expect(prices(drawn({ range: '1D', history, tail: noTail }))).toEqual([
      '100.00',
      '101.00',
      '102.00',
      '102.50',
    ]);
  });
});
