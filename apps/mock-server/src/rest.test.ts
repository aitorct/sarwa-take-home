import {
  API_ERROR_CODES,
  ApiError,
  AssetDetail,
  AssetListResponse,
  HistoryResponse,
  RANGE_IDS,
} from '@markets/contracts';
import { describe, expect, it } from 'vitest';

import { createLatency } from './latency.ts';
import { testApp, testMarket, TEST_NOW } from './testing.ts';
import { UNIVERSE } from './universe.ts';

const { app, waits } = testApp({ latency: () => 120 });

async function get(url: string, headers: Record<string, string> = {}) {
  return app.inject({ method: 'GET', url, headers });
}

describe('GET /assets', () => {
  it('returns every asset with its quote and sparkline, ordered by market cap now', async () => {
    const response = await get('/assets');
    expect(response.statusCode).toBe(200);
    const { assets } = AssetListResponse.parse(response.json());
    expect(assets).toHaveLength(40);
    for (let index = 1; index < assets.length; index++) {
      expect(BigInt(assets[index - 1]!.marketCap) >= BigInt(assets[index]!.marketCap)).toBe(true);
    }
    for (const asset of assets) expect([72, 73]).toContain(asset.sparkline.points.length);
  });

  it('answers with what the market says at that moment, adding each icon’s URL', async () => {
    const { assets } = AssetListResponse.parse((await get('/assets')).json());
    expect(assets.map(({ logoUrl: _, ...asset }) => asset)).toEqual(testMarket().list(TEST_NOW));
  });

  it('asks clients and proxies not to keep the response', async () => {
    const response = await get('/assets');
    expect(response.headers['cache-control']).toBe('no-store');
  });
});

describe('GET /assets/:id', () => {
  it('returns each asset’s detail', async () => {
    for (const id of testMarket().ids) {
      const response = await get(`/assets/${id}`);
      expect(response.statusCode).toBe(200);
      AssetDetail.parse(response.json());
    }
  });

  it('keeps the id apart from the symbol', async () => {
    const detail = AssetDetail.parse((await get('/assets/BRK-B')).json());
    expect(detail.symbol).toBe('BRK.B');
  });

  describe('the description’s language', () => {
    const apple = UNIVERSE.find((asset) => asset.id === 'AAPL')!.description;
    // The raw body and headers, since the contract reads a missing language as English too.
    const detailIn = async (headers: Record<string, string>) => {
      const response = await get('/assets/AAPL', headers);
      expect(response.statusCode).toBe(200);
      const raw = response.json<{ descriptionLanguage: unknown }>();
      const detail = AssetDetail.parse(raw);
      expect(raw.descriptionLanguage).toBe(detail.descriptionLanguage);
      expect(response.headers['content-language']).toBe(detail.descriptionLanguage);
      expect(response.headers.vary).toBe('Accept-Language');
      return detail;
    };

    it.each([
      ['ar', 'ar'],
      ['ar-AE', 'ar'],
      ['es', 'es'],
      ['es-MX', 'es'],
      ['en-GB', 'en'],
      ['fr, es;q=0.8, en;q=0.5', 'es'],
      ['en;q=0.2, ar', 'ar'],
    ] as const)('follows Accept-Language %s', async (header, language) => {
      const detail = await detailIn({ 'accept-language': header });
      expect(detail.descriptionLanguage).toBe(language);
      expect(detail.description).toBe(apple[language]);
    });

    it.each([
      ['no header', {}],
      ['a wildcard', { 'accept-language': '*' }],
      ['a language it lacks', { 'accept-language': 'fr-FR, de;q=0.9' }],
      ['a malformed header', { 'accept-language': ';;;q=x' }],
    ])('answers English for %s', async (_name, headers) => {
      const detail = await detailIn(headers);
      expect(detail.descriptionLanguage).toBe('en');
      expect(detail.description).toBe(apple.en);
    });

    it('sends every stock’s description in each language, valid against the contract', async () => {
      for (const language of ['en', 'es', 'ar'] as const) {
        for (const id of testMarket().ids) {
          const response = await get(`/assets/${id}`, { 'accept-language': language });
          AssetDetail.parse(response.json());
          expect(response.json<{ descriptionLanguage: unknown }>().descriptionLanguage).toBe(
            language,
          );
        }
      }
    });
  });

  it.each([
    ['a very long id', `/assets/${'A'.repeat(101)}`],
    ['a badly encoded id', '/assets/%E0%A4%A'],
    ['a very long id’s history', `/assets/${'A'.repeat(101)}/history?range=1D`],
  ])('answers 404 not_found with the error body for %s', async (_name, url) => {
    const response = await get(url);
    expect(response.statusCode).toBe(404);
    expect(ApiError.parse(response.json()).error.code).toBe('not_found');
  });

  it.each(['ZZZZ', 'aapl', 'BRK.B', 'A'.repeat(21)])('answers 404 for %s', async (id) => {
    const response = await get(`/assets/${encodeURIComponent(id)}`);
    expect(response.statusCode).toBe(404);
    expect(ApiError.parse(response.json()).error.code).toBe('not_found');
  });
});

describe('GET /assets/:id/history', () => {
  it('returns every range', async () => {
    for (const range of RANGE_IDS) {
      const response = await get(`/assets/AAPL/history?range=${range}`);
      expect(response.statusCode).toBe(200);
      const history = HistoryResponse.parse(response.json());
      expect(history.range).toBe(range);
      expect(history.points.at(-1)?.price).toBe(testMarket().quote('AAPL', TEST_NOW).price);
    }
  });

  it.each(['', '?range=2Y', '?range=1d', '?range=1D&range=1W'])(
    'answers 400 invalid_range for "%s"',
    async (query) => {
      const response = await get(`/assets/AAPL/history${query}`);
      expect(response.statusCode).toBe(400);
      expect(ApiError.parse(response.json()).error.code).toBe('invalid_range');
    },
  );

  it('answers 404 for an unknown asset before checking the range', async () => {
    const response = await get('/assets/ZZZZ/history?range=2Y');
    expect(response.statusCode).toBe(404);
    expect(ApiError.parse(response.json()).error.code).toBe('not_found');
  });
});

describe('errors and latency', () => {
  it('uses only the error codes contracts lists', async () => {
    for (const url of ['/assets/ZZZZ', '/assets/AAPL/history?range=2Y']) {
      const { code } = ApiError.parse((await get(url)).json()).error;
      expect(API_ERROR_CODES).toContain(code);
    }
  });

  it('waits before every asset response, and never for /health', async () => {
    waits.length = 0;
    await get('/assets');
    await get('/assets/AAPL');
    await get('/assets/AAPL/history?range=1W');
    await get('/health');
    expect(waits).toEqual([120, 120, 120]);
  });

  it('draws each wait between 75 and 225 ms at the default 150 ms, from a seeded stream', () => {
    const latency = createLatency(150, 1);
    const draws = Array.from({ length: 1000 }, latency);
    expect(Math.min(...draws)).toBeGreaterThanOrEqual(75);
    expect(Math.max(...draws)).toBeLessThanOrEqual(225);
    expect(new Set(draws).size).toBeGreaterThan(100);
    expect(Array.from({ length: 1000 }, createLatency(150, 1))).toEqual(draws);
    expect(createLatency(0, 1)()).toBe(0);
  });
});
