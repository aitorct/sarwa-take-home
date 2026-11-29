import { AssetId, hasPrecision, Price, SECTORS } from '@markets/contracts';
import { describe, expect, it } from 'vitest';

import { ANCHOR, DESCRIPTION_LANGUAGES, UNIVERSE } from './universe.ts';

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
      for (const language of DESCRIPTION_LANGUAGES) {
        const description = asset.description[language];
        expect(description).toMatch(/\.$/);
        // Neither Western nor Arabic-Indic digits.
        expect(description).not.toMatch(/[0-9\u0660-\u0669\u06F0-\u06F9]/);
        expect(description.split('. ').length).toBeLessThanOrEqual(2);
      }
      expect(asset.averageDailyVolume).toBeGreaterThan(0);
    }
  });

  it('describes every stock in English, Spanish and Arabic', () => {
    for (const { description } of UNIVERSE) {
      expect(Object.keys(description).sort()).toEqual([...DESCRIPTION_LANGUAGES].sort());
      expect(description.en).toMatch(/^[A-Z]/);
      expect(description.es).toMatch(/^\p{Lu}/u);
      expect(description.es).not.toBe(description.en);
      expect(description.es).not.toMatch(/\p{Script=Arabic}/u);
    }
  });

  it('writes the Arabic descriptions so they lay out right to left with their Latin names in order', () => {
    for (const { description } of UNIVERSE) {
      // The first strong character sets a paragraph's direction on both platforms.
      expect(description.ar).toMatch(/^\p{Script=Arabic}/u);
      // A comma between two Latin names would join them into one left-to-right run, read in the
      // wrong order; "و" keeps each name its own run.
      expect(description.ar).not.toMatch(/[A-Za-z][^\p{Script=Arabic}]*[،,]\s*[A-Za-z]/u);
      // Punctuation or a symbol ending a Latin name before a space or Arabic text, such as the
      // "+" of "Disney+", would move to its other side without a left-to-right mark.
      expect(description.ar).not.toMatch(/[A-Za-z][!-,./:-@[-`{-~]+(?=[\s\p{Script=Arabic}])/u);
      // A Latin name broken at its hyphen would show the hyphen at the line's other end.
      expect(description.ar).not.toMatch(/[A-Za-z]-(?!\u2060)/);
    }
  });

  it('anchors the market at 2026-11-01', () => {
    expect(new Date(ANCHOR).toISOString()).toBe('2026-11-01T00:00:00.000Z');
  });
});
