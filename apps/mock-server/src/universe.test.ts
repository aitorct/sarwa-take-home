import { AssetId, hasPrecision, Price, SECTORS } from '@markets/contracts';
import { describe, expect, it } from 'vitest';

import { ANCHOR, UNIVERSE } from './universe.ts';

const marketCap = (asset: (typeof UNIVERSE)[number]) =>
  Number(asset.price) * asset.sharesOutstanding;

describe('the universe', () => {
  it('has 40 stocks with unique ids and symbols', () => {
    expect(UNIVERSE).toHaveLength(40);
    expect(new Set(UNIVERSE.map((asset) => asset.id)).size).toBe(40);
    expect(new Set(UNIVERSE.map((asset) => asset.symbol)).size).toBe(40);
  });

  it('covers all 11 sectors', () => {
    expect(new Set(UNIVERSE.map((asset) => asset.sector))).toEqual(new Set(SECTORS));
  });

  it('lists the stocks in market-cap order at the anchor', () => {
    const caps = UNIVERSE.map(marketCap);
    expect(caps).toEqual([...caps].sort((a, b) => b - a));
  });

  it('keeps ids apart from symbols where a ticker isn’t URL-safe', () => {
    const berkshire = UNIVERSE.find((asset) => asset.id === 'BRK-B');
    expect(berkshire?.symbol).toBe('BRK.B');
    for (const asset of UNIVERSE) expect(AssetId.safeParse(asset.id).success).toBe(true);
  });

  it('prices every stock at its precision, with one above $1,000 to show digit grouping', () => {
    for (const asset of UNIVERSE) {
      expect(Price.safeParse(asset.price).success).toBe(true);
      expect(hasPrecision(asset.price, asset.precision)).toBe(true);
    }
    expect(UNIVERSE.some((asset) => Number(asset.price) > 1000)).toBe(true);
  });

  it('gives a few stocks negative trends, so long ranges show losses too', () => {
    expect(UNIVERSE.filter((asset) => asset.trend < 0).length).toBeGreaterThanOrEqual(3);
    for (const asset of UNIVERSE) {
      expect(asset.volatility).toBeGreaterThanOrEqual(0.15);
      expect(asset.volatility).toBeLessThanOrEqual(0.55);
    }
  });

  it('keeps names short and descriptions factual, with no figures to go out of date', () => {
    for (const asset of UNIVERSE) {
      expect(asset.name.length).toBeLessThan(24);
      expect(asset.description).toMatch(/^[A-Z].*\.$/);
      expect(asset.description).not.toMatch(/\d/);
      expect(asset.description.split('. ').length).toBeLessThanOrEqual(2);
      expect(asset.averageDailyVolume).toBeGreaterThan(0);
    }
  });

  it('anchors the market at 2026-11-01', () => {
    expect(new Date(ANCHOR).toISOString()).toBe('2026-11-01T00:00:00.000Z');
  });
});
