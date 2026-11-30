import type { Quote } from '@markets/contracts';

import { QuoteStore, TAIL_MAX_POINTS, TAIL_STEP_MS } from '../QuoteStore';

const DAY = 24 * 60 * 60 * 1000;
// A moment on a 5-minute boundary.
const T0 = 1_795_600_000_000 - (1_795_600_000_000 % TAIL_STEP_MS);

function quote(overrides: Partial<Quote> & { ts: number }): Quote {
  return {
    id: 'AAPL',
    price: '189.23',
    reference24h: '186.92',
    reference24hTs: T0 - DAY,
    high24h: '190.00',
    low24h: '185.00',
    volume24h: 1000,
    ...overrides,
  };
}

describe('QuoteStore', () => {
  it('takes a quote only when it is newer, for every source and field', () => {
    const store = new QuoteStore();
    store.apply([quote({ ts: T0 + 2000 })], 'frame');
    const headline = store.getHeadline('AAPL');
    const stats = store.getStats('AAPL');
    for (const source of ['rest', 'snapshot', 'frame'] as const) {
      store.apply(
        [quote({ ts: T0 + 1000, price: '1.00', high24h: '999.00', volume24h: 1 })],
        source,
      );
      store.apply([quote({ ts: T0 + 2000, price: '2.00' })], source);
    }
    expect(store.getHeadline('AAPL')).toBe(headline);
    expect(store.getStats('AAPL')).toBe(stats);
  });

  it('gives a price a direction only from live frames', () => {
    const store = new QuoteStore();
    store.apply([quote({ ts: T0, price: '189.23' })], 'rest');
    expect(store.getHeadline('AAPL')).toMatchObject({ price: '189.23', move: 'none' });
    store.apply([quote({ ts: T0 + 1000, price: '189.30' })], 'frame');
    expect(store.getHeadline('AAPL')).toMatchObject({ move: 'up', changedAt: T0 + 1000 });
    store.apply([quote({ ts: T0 + 2000, price: '189.10' })], 'frame');
    expect(store.getHeadline('AAPL')).toMatchObject({ move: 'down' });
    store.apply([quote({ ts: T0 + 3000, price: '189.50' })], 'snapshot');
    expect(store.getHeadline('AAPL')).toMatchObject({ price: '189.50', move: 'none' });
    store.apply([quote({ ts: T0 + 4000, price: '189.40' })], 'rest');
    expect(store.getHeadline('AAPL')).toMatchObject({ price: '189.40', move: 'none' });
  });

  it('keeps the headline when only the volume changes, and notifies only stats listeners', () => {
    const store = new QuoteStore();
    store.apply([quote({ ts: T0 })], 'frame');
    const headline = store.getHeadline('AAPL');
    const onHeadline = jest.fn();
    const onStats = jest.fn();
    const onTail = jest.fn();
    store.subscribe('AAPL', 'headline', onHeadline);
    store.subscribe('AAPL', 'stats', onStats);
    store.subscribe('AAPL', 'tail', onTail);

    store.apply([quote({ ts: T0 + 1000, volume24h: 1200 })], 'frame');

    expect(store.getHeadline('AAPL')).toBe(headline);
    expect(store.getHeadline('AAPL')!.changedAt).toBe(T0);
    expect(store.getStats('AAPL')!.volume24h).toBe(1200);
    expect(onHeadline).not.toHaveBeenCalled();
    expect(onTail).not.toHaveBeenCalled();
    expect(onStats).toHaveBeenCalledTimes(1);
  });

  it('updates the reference without a price change, keeping the change’s time but no move', () => {
    const store = new QuoteStore();
    store.apply([quote({ ts: T0, price: '189.00' })], 'rest');
    store.apply([quote({ ts: T0 + 1000, price: '189.10' })], 'frame');
    store.apply(
      [
        quote({
          ts: T0 + 2000,
          price: '189.10',
          reference24h: '187.00',
          reference24hTs: T0 - DAY + TAIL_STEP_MS,
        }),
      ],
      'frame',
    );
    expect(store.getHeadline('AAPL')).toEqual({
      price: '189.10',
      changedAt: T0 + 1000,
      move: 'none',
      reference24h: '187.00',
      reference24hTs: T0 - DAY + TAIL_STEP_MS,
    });
  });

  it('calls each listener once per frame, after applying the whole frame', () => {
    const store = new QuoteStore();
    store.apply([quote({ ts: T0 }), quote({ id: 'MSFT', ts: T0 })], 'snapshot');
    const seen: (string | undefined)[] = [];
    const listener = jest.fn(() => {
      seen.push(store.getHeadline('AAPL')?.price, store.getHeadline('MSFT')?.price);
    });
    store.subscribe('AAPL', 'headline', listener);
    store.subscribe('MSFT', 'headline', listener);

    store.apply(
      [
        quote({ ts: T0 + 1000, price: '190.00' }),
        quote({ ts: T0 + 1100, price: '190.10' }),
        quote({ id: 'MSFT', ts: T0 + 1000, price: '420.00' }),
      ],
      'frame',
    );

    expect(listener).toHaveBeenCalledTimes(1);
    expect(seen).toEqual(['190.10', '420.00']);
  });

  it('notifies listeners that subscribed before the asset had a quote', () => {
    const store = new QuoteStore();
    const listener = jest.fn();
    store.subscribe('NVDA', 'headline', listener);
    store.apply([quote({ id: 'NVDA', ts: T0 })], 'rest');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getHeadline('NVDA')?.price).toBe('189.23');
  });

  it('stops calling a listener once it unsubscribes', () => {
    const store = new QuoteStore();
    const listener = jest.fn();
    const unsubscribe = store.subscribe('AAPL', 'headline', listener);
    unsubscribe();
    store.apply([quote({ ts: T0 })], 'frame');
    expect(listener).not.toHaveBeenCalled();
  });

  describe('holders', () => {
    it('counts holders and reports only the first and the last', () => {
      const store = new QuoteStore();
      const changes: unknown[] = [];
      store.onHoldChange((change) => changes.push(change));

      const releaseFirst = store.hold(['AAPL', 'MSFT', 'AAPL']);
      const releaseSecond = store.hold(['AAPL']);
      expect(changes).toEqual([{ added: ['AAPL', 'MSFT'], removed: [] }]);
      expect(store.heldIds().sort()).toEqual(['AAPL', 'MSFT']);

      releaseFirst();
      releaseFirst();
      expect(changes).toEqual([
        { added: ['AAPL', 'MSFT'], removed: [] },
        { added: [], removed: ['MSFT'] },
      ]);
      releaseSecond();
      expect(changes.at(-1)).toEqual({ added: [], removed: ['AAPL'] });
      expect(store.heldIds()).toEqual([]);
    });

    it('keeps an asset’s quote and tail after its last holder leaves', () => {
      const store = new QuoteStore();
      const release = store.hold(['AAPL']);
      store.apply([quote({ ts: T0 })], 'snapshot');
      release();
      expect(store.getHeadline('AAPL')?.price).toBe('189.23');
    });
  });

  describe('the tail', () => {
    it('takes the last price before each 1D boundary as the boundary’s point', () => {
      const store = new QuoteStore();
      store.apply([quote({ ts: T0 + TAIL_STEP_MS - 1000, price: '189.00' })], 'frame');
      store.apply([quote({ ts: T0 + TAIL_STEP_MS + 500, price: '189.50' })], 'frame');
      store.apply([quote({ ts: T0 + TAIL_STEP_MS + 1500, price: '189.60' })], 'frame');
      expect(store.getTail('AAPL')).toEqual({
        points: [{ ts: T0 + TAIL_STEP_MS, price: '189.00' }],
        gapAt: undefined,
      });
    });

    it('reports a gap longer than a step instead of bridging it', () => {
      const store = new QuoteStore();
      store.apply([quote({ ts: T0 + 1000 })], 'frame');
      store.apply([quote({ ts: T0 + 1000 + TAIL_STEP_MS * 3, price: '191.00' })], 'snapshot');
      expect(store.getTail('AAPL')).toEqual({ points: [], gapAt: T0 + 1000 });
    });

    it('starts after the reference whenever the reference moves', () => {
      const store = new QuoteStore();
      let ts = T0 + 1000;
      for (let step = 0; step < 4; step += 1, ts += TAIL_STEP_MS) {
        store.apply([quote({ ts, price: `18${step}.00` })], 'frame');
      }
      expect(store.getTail('AAPL').points.map((point) => point.ts)).toEqual([
        T0 + TAIL_STEP_MS,
        T0 + 2 * TAIL_STEP_MS,
        T0 + 3 * TAIL_STEP_MS,
      ]);
      store.apply([quote({ ts, reference24hTs: T0 + 2 * TAIL_STEP_MS })], 'frame');
      expect(store.getTail('AAPL').points.map((point) => point.ts)).toEqual([
        T0 + 3 * TAIL_STEP_MS,
        T0 + 4 * TAIL_STEP_MS,
      ]);
    });

    it('stays within one day of points over 30 simulated days', () => {
      const moving = new QuoteStore();
      const fixed = new QuoteStore();
      for (let ts = T0; ts < T0 + 30 * DAY; ts += 60_000) {
        const reference24hTs = Math.floor((ts - DAY) / TAIL_STEP_MS) * TAIL_STEP_MS;
        const price = (100 + (ts % 997) / 100).toFixed(2);
        moving.apply([quote({ ts, price, reference24hTs })], 'frame');
        fixed.apply([quote({ ts, price, reference24hTs: T0 - DAY })], 'frame');
      }
      const tail = moving.getTail('AAPL');
      const reference = moving.getHeadline('AAPL')!.reference24hTs;
      expect(tail.points.length).toBeLessThanOrEqual(TAIL_MAX_POINTS);
      expect(tail.points.every((point) => point.ts > reference)).toBe(true);
      expect(fixed.getTail('AAPL').points).toHaveLength(TAIL_MAX_POINTS);
      expect(TAIL_MAX_POINTS).toBe(288);
    });
  });
});

it('accepts a newer reference at the same trade timestamp without rolling the price', () => {
  const store = new QuoteStore();
  store.apply([quote({ ts: T0 })], 'rest');
  const advanced = quote({
    ts: T0,
    reference24hTs: T0 - DAY + 300_000,
    reference24h: '187.00',
    volume24h: 1200,
  });
  store.apply([advanced], 'snapshot');
  expect(store.getHeadline('AAPL')).toMatchObject({
    changedAt: T0,
    price: advanced.price,
    reference24h: '187.00',
    move: 'none',
  });
  expect(store.getStats('AAPL')?.volume24h).toBe(1200);
  store.apply([quote({ ts: T0 + 1, price: '190.00' })], 'rest');
  expect(store.getHeadline('AAPL')?.price).toBe(advanced.price);
});
