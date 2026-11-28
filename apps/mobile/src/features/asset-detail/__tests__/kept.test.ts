import type { HistoryPoint } from '@markets/contracts';

import type { Tail } from '@/core/realtime';

import { keepText, keptBody, keptSeries, keptText } from '../chart/kept';
import { preparePoints } from '../chart/prepare';
import { CHART_POINTS } from '../chart/resample';

const T0 = 1_795_768_800_000;
const HOUR = 3_600_000;

function history(): HistoryPoint[] {
  return Array.from({ length: 30 }, (_, index) => ({
    ts: T0 + index * HOUR,
    price: (100 + index).toFixed(2),
  }));
}

describe('kept series, bodies and text', () => {
  it('returns the same series and body when a range comes back with the same history', () => {
    const points = history();
    const first = keptSeries({ range: '1W', history: points }, 'AAPL');
    // Another range is drawn in between, then the first comes back.
    keptSeries({ range: '1M', history: history() }, 'AAPL');
    const again = keptSeries({ range: '1W', history: points }, 'AAPL');
    expect(again).toBe(first);
    expect(keptBody(again!)).toBe(keptBody(first!));
    expect(keptBody(first!)).toHaveLength(CHART_POINTS - 1);
  });

  it('makes a new series for a new tail or a moved reference', () => {
    const points = history();
    const tail: Tail = { points: [], gapAt: undefined };
    const reference = { reference24h: '100.00', reference24hTs: T0 };
    const first = keptSeries({ range: '1D', history: points, tail, reference }, 'AAPL');
    expect(
      keptSeries({ range: '1D', history: points, tail, reference: { ...reference } }, 'AAPL'),
    ).toBe(first);
    expect(
      keptSeries(
        {
          range: '1D',
          history: points,
          tail: { points: [], gapAt: undefined },
          reference,
        },
        'AAPL',
      ),
    ).not.toBe(first);
    expect(
      keptSeries(
        {
          range: '1D',
          history: points,
          tail,
          reference: { reference24h: '100.50', reference24hTs: T0 + 60_000 },
        },
        'AAPL',
      ),
    ).not.toBe(first);
  });

  it('reuses the body when a refetch brings the same points with a new fetched price', () => {
    const first = history();
    const refetched = history();
    refetched[refetched.length - 1] = { ts: T0 + 40 * HOUR, price: '131.00' };
    const before = keptBody(keptSeries({ range: '3M', history: first }, 'AAPL')!);
    // Another stock's 3M in between doesn't stop the reuse.
    const other = history().map((point) => ({ ...point, price: '50.00' }));
    keptSeries({ range: '3M', history: other }, 'MSFT');
    expect(keptBody(keptSeries({ range: '3M', history: refetched }, 'AAPL')!)).toBe(before);

    const moved = history();
    moved[3] = { ...moved[3]!, price: '99.00' };
    expect(keptBody(keptSeries({ range: '3M', history: moved }, 'AAPL')!)).not.toBe(before);
  });

  it('keeps each body’s text per formatting options', () => {
    const body = keptBody(keptSeries({ range: '1W', history: history() }, 'AAPL')!);
    const options = { range: '1W', precision: 2, locale: 'en-US', hour12: true } as const;
    const text = preparePoints(body, { ...options, timeZone: 'UTC' });
    expect(keptText(body, 'en-US|UTC')).toBeUndefined();
    keepText(body, 'en-US|UTC', text);
    expect(keptText(body, 'en-US|UTC')).toBe(text);
    expect(keptText(body, 'es-ES|UTC')).toBeUndefined();
  });
});
