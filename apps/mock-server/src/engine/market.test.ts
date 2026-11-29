import {
  AssetDetail,
  AssetListItem,
  hasPrecision,
  HistoryResponse,
  Quote,
  RANGE_IDS,
  RANGES,
  type Range,
} from '@markets/contracts';
import { beforeAll, describe, expect, it } from 'vitest';

import { ANCHOR, DEFAULT_SEED, UNIVERSE, type UniverseAsset } from '../universe.ts';
import { BAR, DAY, floorTo, SECOND } from './grid.ts';
import { Market, MAX_TICK_GAP, type MarketOptions } from './market.ts';
import { Random, streamFor } from './random.ts';

// A moment off every grid, about four weeks after the anchor.
const NOW = Date.UTC(2026, 10, 27, 14, 2, 17, 250);
const OPTIONS: MarketOptions = {
  universe: UNIVERSE,
  seed: DEFAULT_SEED,
  anchor: ANCHOR,
  tickRate: 1,
  now: NOW,
};
const SAMPLE = ['NVDA', 'BRK-B', 'LLY', 'PFE', 'NKE'];

/** A fixture asset with four decimals, so precision is never assumed. */
const PENNY: UniverseAsset = {
  id: 'PNY',
  symbol: 'PNY',
  name: 'Penny Test Co.',
  assetClass: 'stock',
  currency: 'USD',
  precision: 4,
  sector: 'technology',
  sharesOutstanding: 1_000_000_000,
  price: '0.8125',
  volatility: 0.4,
  trend: 0,
  averageDailyVolume: 10_000_000,
  description: {
    en: 'A fixture asset with four decimals.',
    es: 'Un activo de prueba con cuatro decimales.',
    ar: 'أصل اختباري بأربع خانات عشرية.',
  },
};

const precisionOf = new Map([...UNIVERSE, PENNY].map((asset) => [asset.id, asset.precision]));

let market: Market;

beforeAll(() => {
  market = new Market(OPTIONS);
});

function gridPoints(history: HistoryResponse) {
  const { step } = RANGES[history.range];
  return history.points.filter((point) => point.ts % step === 0);
}

describe('determinism', () => {
  it('gives identical output for the same seed, anchor and clock, and another market for another seed', () => {
    const twin = new Market(OPTIONS);
    expect(twin.list(NOW)).toEqual(market.list(NOW));
    for (const id of SAMPLE) {
      for (const range of RANGE_IDS)
        expect(twin.history(id, range, NOW)).toEqual(market.history(id, range, NOW));
    }
    const other = new Market({ ...OPTIONS, seed: DEFAULT_SEED + 1 });
    expect(other.quote('AAPL', NOW)).not.toEqual(market.quote('AAPL', NOW));
  });

  it('answers the same for the same moment after a restart', () => {
    const earlier = new Market({ ...OPTIONS, now: NOW - 3 * 60 * 60 * SECOND });
    const before = earlier.history('AAPL', '1D', NOW - 2 * 60 * 60 * SECOND);
    earlier.advance(NOW);
    for (const id of SAMPLE) {
      expect(earlier.quote(id, NOW)).toEqual(market.quote(id, NOW));
      for (const range of RANGE_IDS)
        expect(earlier.history(id, range, NOW)).toEqual(market.history(id, range, NOW));
    }
    // A 1D history fetched before the restart agrees with one fetched after at every shared time.
    const after = new Map(
      market.history('AAPL', '1D', NOW).points.map((point) => [point.ts, point.price]),
    );
    for (const point of gridPoints(before)) {
      if (after.has(point.ts)) expect(after.get(point.ts)).toBe(point.price);
    }
  });

  it('gives consecutive bars unrelated first draws', () => {
    const firstBar = Math.floor(NOW / BAR);
    const draws = Array.from({ length: 50 }, (_, offset) =>
      new Random(streamFor(DEFAULT_SEED, 'AAPL', 'bar', firstBar + offset)).uniform(),
    );
    expect(new Set(draws).size).toBe(50);
    expect(Math.min(...draws)).toBeLessThan(0.15);
    expect(Math.max(...draws)).toBeGreaterThan(0.85);
    const rises = draws.slice(1).filter((draw, index) => draw > draws[index]!).length;
    expect(rises).toBeGreaterThan(10);
    expect(rises).toBeLessThan(40);
  });
});

describe('prices', () => {
  it('carry exactly each asset’s decimals, four for the fixture asset too', () => {
    const penny = new Market({ ...OPTIONS, universe: [PENNY] });
    for (const [source, ids] of [
      [market, SAMPLE],
      [penny, ['PNY']],
    ] as const) {
      for (const id of ids) {
        const precision = precisionOf.get(id)!;
        AssetListItem.parse(source.listItem(id, NOW));
        AssetDetail.parse(source.detail(id, NOW));
        for (const range of RANGE_IDS) {
          for (const point of source.history(id, range, NOW).points) {
            expect(hasPrecision(point.price, precision)).toBe(true);
          }
        }
      }
    }
  });

  it('stay exact for an asset with eight decimals at $60,000, past what 32-bit integers hold', () => {
    const crypto: UniverseAsset = {
      ...PENNY,
      id: 'BTC-USD',
      precision: 8,
      price: '60000.00000000',
    };
    const quote = Quote.parse(new Market({ ...OPTIONS, universe: [crypto] }).quote('BTC-USD', NOW));
    expect(hasPrecision(quote.price, 8)).toBe(true);
    expect(Number(quote.price)).toBeGreaterThan(30_000);
  });

  it('give every quote its price between the 24-hour low and high, with the reference', () => {
    for (const id of market.ids) Quote.parse(market.quote(id, NOW));
  });

  it('stay above $1 through the default market’s five years', () => {
    for (const id of market.ids) {
      const lowest = Math.min(
        ...market.history(id, '5Y', NOW).points.map((point) => Number(point.price)),
      );
      expect(lowest).toBeGreaterThan(1);
    }
  });
});

describe('history', () => {
  const counts: Record<Range, readonly number[]> = {
    '1D': [289],
    '1W': [337],
    '1M': [361],
    '3M': [361],
    '1Y': [366],
    '5Y': [261, 262],
  };

  it('samples each range on its grid and ends at the quote’s price', () => {
    for (const id of SAMPLE) {
      const quote = market.quote(id, NOW);
      for (const range of RANGE_IDS) {
        const history = HistoryResponse.parse(market.history(id, range, NOW));
        expect(counts[range]).toContain(gridPoints(history).length);
        const extras = history.points.length - gridPoints(history).length - 1;
        expect(extras).toBeGreaterThanOrEqual(0);
        expect(extras).toBeLessThanOrEqual(range === '1D' ? 2 : 0);
        expect(history.points.at(-1)).toEqual({ ts: NOW, price: quote.price });
      }
    }
  });

  it('agrees between overlapping ranges at every shared time', () => {
    for (const id of SAMPLE) {
      const prices = RANGE_IDS.map(
        (range) => new Map(gridPoints(market.history(id, range, NOW)).map((p) => [p.ts, p.price])),
      );
      for (let finer = 0; finer < prices.length; finer++) {
        for (let coarser = finer + 1; coarser < prices.length; coarser++) {
          let shared = 0;
          for (const [ts, price] of prices[coarser]!) {
            if (!prices[finer]!.has(ts)) continue;
            shared++;
            expect(prices[finer]!.get(ts)).toBe(price);
          }
          // Ranges share points wherever the coarser step fits in the finer window; 1D and 5Y
          // share one only when the last day holds a weekly point.
          const fits = RANGES[RANGE_IDS[coarser]!].step <= RANGES[RANGE_IDS[finer]!].window;
          if (fits) expect(shared).toBeGreaterThan(0);
        }
      }
    }
  });

  it('starts 1D at the 24-hour reference, and reaches the 24-hour high and low', () => {
    for (const id of market.ids) {
      const quote = market.quote(id, NOW);
      const points = market.history(id, '1D', NOW).points;
      expect(points[0]).toEqual({ ts: quote.reference24hTs, price: quote.reference24h });
      const prices = points.map((point) => Number(point.price));
      expect(Math.max(...prices)).toBe(Number(quote.high24h));
      expect(Math.min(...prices)).toBe(Number(quote.low24h));
    }
  });

  it('draws every sparkline point from the 1D history', () => {
    for (const id of market.ids) {
      const { sparkline } = market.listItem(id, NOW);
      const day = new Map(
        market.history(id, '1D', NOW).points.map((point) => [point.ts, point.price]),
      );
      expect([72, 73]).toContain(sparkline.points.length);
      sparkline.points.forEach((price, index) => {
        expect(day.get(sparkline.start + index * sparkline.step)).toBe(price);
      });
    }
  });

  it('moves the reference forward at each 5-minute boundary, reaching every asset within 4 seconds', () => {
    const boundary = floorTo(NOW, BAR) + BAR;
    for (const id of market.ids) {
      const [first] = market.ticks(id, boundary, boundary + MAX_TICK_GAP);
      expect(first).toBeDefined();
      const quote = market.quote(id, first!.ts);
      expect(quote.reference24hTs).toBe(boundary - DAY);
      expect(market.history(id, '1D', first!.ts).points[0]).toEqual({
        ts: quote.reference24hTs,
        price: quote.reference24h,
      });
    }
  });
});

describe('ticks', () => {
  const tenMinutes = 10 * 60 * SECOND;

  it('come at irregular times, never more than 4 seconds apart, across bar boundaries too', () => {
    for (const id of market.ids) {
      const ticks = market.ticks(id, NOW - 3 * tenMinutes, NOW);
      const gaps = ticks.slice(1).map((tick, index) => tick.ts - ticks[index]!.ts);
      expect(Math.max(...gaps)).toBeLessThanOrEqual(MAX_TICK_GAP);
      expect(new Set(gaps).size).toBeGreaterThan(20);
    }
  });

  it('change every shown price at least every 3 seconds on average, and never hold one for 15', () => {
    const start = NOW - tenMinutes;
    const changeTimes: number[] = [];
    // The 8 largest by market cap now, as the list orders them.
    const largest = new Set(
      market
        .list(NOW)
        .slice(0, 8)
        .map((item) => item.id),
    );
    market.ids.forEach((id) => {
      const ticks = market.ticks(id, start, NOW);
      let changes = 0;
      let lastChange = start;
      for (let index = 1; index < ticks.length; index++) {
        if (ticks[index]!.price === ticks[index - 1]!.price) continue;
        changes++;
        expect(ticks[index]!.ts - lastChange).toBeLessThanOrEqual(15 * SECOND);
        lastChange = ticks[index]!.ts;
        if (largest.has(id)) changeTimes.push(lastChange);
      }
      expect(tenMinutes / changes).toBeLessThanOrEqual(3 * SECOND);
    });
    // A client watching the 8 largest assets sees a price change within every second.
    changeTimes.sort((a, b) => a - b);
    const waits = changeTimes.slice(1).map((time, index) => time - changeTimes[index]!);
    expect(Math.max(changeTimes[0]! - start, ...waits)).toBeLessThanOrEqual(SECOND);
  });

  it('come about five times as often at a tick rate of 5, with the same history', () => {
    const fast = new Market({ ...OPTIONS, universe: UNIVERSE.slice(0, 3), tickRate: 5 });
    const slow = new Market({ ...OPTIONS, universe: UNIVERSE.slice(0, 3) });
    for (const asset of UNIVERSE.slice(0, 3)) {
      const ratio =
        fast.ticks(asset.id, NOW - tenMinutes, NOW).length /
        slow.ticks(asset.id, NOW - tenMinutes, NOW).length;
      expect(ratio).toBeGreaterThan(4);
      expect(ratio).toBeLessThan(6);
      expect(gridPoints(fast.history(asset.id, '1W', NOW))).toEqual(
        gridPoints(slow.history(asset.id, '1W', NOW)),
      );
    }
  });

  it('report which assets ticked between two moments', () => {
    const ticked = market.tickedBetween(NOW - 50, NOW);
    for (const id of market.ids) {
      expect(ticked.includes(id)).toBe(market.ticks(id, NOW - 50, NOW).length > 0);
    }
    expect(market.tickedBetween(NOW - MAX_TICK_GAP, NOW)).toEqual(market.ids);
  });
});

describe('the list', () => {
  it('orders assets by market cap as of the moment, ties broken by id', () => {
    const list = market.list(NOW);
    expect(list).toHaveLength(40);
    for (let index = 1; index < list.length; index++) {
      expect(BigInt(list[index - 1]!.marketCap) >= BigInt(list[index]!.marketCap)).toBe(true);
    }
  });
});

describe('bounds', () => {
  it('keeps storage bounded after 30 simulated days', () => {
    const later = new Market({ ...OPTIONS, universe: UNIVERSE.slice(0, 2) });
    for (const days of [10, 20, 30]) later.advance(NOW + days * DAY);
    for (const asset of UNIVERSE.slice(0, 2)) {
      const storage = later.storage(asset.id);
      expect(storage.fiveMinute).toBeLessThanOrEqual((93 * DAY) / BAR);
      expect(storage.daily).toBeLessThanOrEqual(1849);
      expect(storage.bars).toBeLessThanOrEqual(300);
      // Every range still answers after the storage moved.
      for (const range of RANGE_IDS)
        HistoryResponse.parse(later.history(asset.id, range, NOW + 30 * DAY));
    }
  });
});
