import { describe, expect, it } from 'vitest';

import {
  assetDetail,
  assetListItem,
  assetListResponse,
  apiError,
  historyResponse,
  quote,
} from './fixtures.ts';
import { MarketAsset } from './asset.ts';
import { Quote } from './quote.ts';
import {
  ApiError,
  AssetDetail,
  AssetListItem,
  AssetListResponse,
  HistoryQuery,
  HistoryResponse,
} from './rest.ts';

describe('the REST fixtures', () => {
  it('each parses with its schema', () => {
    expect(AssetListResponse.parse(assetListResponse)).toEqual(assetListResponse);
    expect(AssetDetail.parse(assetDetail)).toEqual(assetDetail);
    expect(HistoryResponse.parse(historyResponse)).toEqual(historyResponse);
    expect(ApiError.parse(apiError)).toEqual(apiError);
  });
});

describe('MarketAsset', () => {
  it('accepts sectors and asset classes it doesn’t know, so a new one never fails a payload', () => {
    const crypto = {
      ...assetListItem,
      id: 'BTC-USD',
      symbol: 'BTC',
      assetClass: 'crypto',
      sector: 'digital-assets',
    };
    expect(MarketAsset.safeParse(crypto).success).toBe(true);
  });

  it('rejects ids that aren’t uppercase and URL-safe, and currencies that aren’t ISO codes', () => {
    expect(MarketAsset.safeParse({ ...assetListItem, id: 'aapl' }).success).toBe(false);
    expect(MarketAsset.safeParse({ ...assetListItem, id: 'BRK.B' }).success).toBe(false);
    expect(MarketAsset.safeParse({ ...assetListItem, currency: 'usd' }).success).toBe(false);
  });

  it('drops fields it doesn’t know, so new fields are additive', () => {
    const parsed = MarketAsset.parse({ ...assetListItem, logoUrl: 'https://example.com/aapl.png' });
    expect(parsed).not.toHaveProperty('logoUrl');
  });
});

describe('Quote', () => {
  it('rejects a price outside the 24-hour low and high', () => {
    expect(Quote.safeParse({ ...quote, price: '190.11' }).success).toBe(false);
    expect(Quote.safeParse({ ...quote, price: '186.94' }).success).toBe(false);
  });

  it('rejects a reference outside the 24-hour low and high, or after the last price', () => {
    expect(Quote.safeParse({ ...quote, reference24h: '186.00' }).success).toBe(false);
    expect(Quote.safeParse({ ...quote, reference24hTs: quote.ts + 1 }).success).toBe(false);
  });

  it('rejects a fractional volume or time', () => {
    expect(Quote.safeParse({ ...quote, volume24h: 1.5 }).success).toBe(false);
    expect(Quote.safeParse({ ...quote, ts: 1.5 }).success).toBe(false);
  });
});

describe('precision', () => {
  it('rejects a list item whose quote or sparkline has other decimals than the asset', () => {
    const item = AssetListItem.safeParse({ ...assetListItem, quote: { ...quote, price: '189.2' } });
    expect(item.success).toBe(false);
    expect(item.error?.issues[0]?.path).toEqual(['quote', 'price']);

    const sparkline = { ...assetListItem.sparkline, points: ['187.62', '188.0'] };
    const withSparkline = AssetListItem.safeParse({ ...assetListItem, sparkline });
    expect(withSparkline.error?.issues[0]?.path).toEqual(['sparkline', 'points', 1]);
  });

  it('accepts an asset with four decimals, so precision is never assumed', () => {
    const penny = {
      ...assetListItem,
      precision: 4,
      quote: {
        ...quote,
        price: '0.8125',
        reference24h: '0.8000',
        high24h: '0.8300',
        low24h: '0.7950',
      },
      sparkline: { ...assetListItem.sparkline, points: ['0.8010', '0.8120'] },
    };
    expect(AssetListItem.safeParse(penny).success).toBe(true);
  });

  it('rejects a detail whose quote has other decimals than the asset', () => {
    const detail = AssetDetail.safeParse({ ...assetDetail, quote: { ...quote, price: '189.2' } });
    expect(detail.error?.issues[0]?.path).toEqual(['quote', 'price']);
  });

  it('rejects a detail whose quote belongs to another asset', () => {
    const detail = AssetDetail.safeParse({ ...assetDetail, quote: { ...quote, id: 'MSFT' } });
    expect(detail.error?.issues[0]?.path).toEqual(['quote', 'id']);
  });
});

describe('HistoryResponse', () => {
  it('rejects points out of time order, and fewer than two points', () => {
    const [first, second] = historyResponse.points;
    expect(HistoryResponse.safeParse({ ...historyResponse, points: [second, first] }).success).toBe(
      false,
    );
    expect(HistoryResponse.safeParse({ ...historyResponse, points: [first] }).success).toBe(false);
  });

  it('rejects a range it doesn’t know', () => {
    expect(HistoryResponse.safeParse({ ...historyResponse, range: '2Y' }).success).toBe(false);
    expect(HistoryQuery.safeParse({ range: '1W' }).success).toBe(true);
    expect(HistoryQuery.safeParse({ range: '1w' }).success).toBe(false);
    expect(HistoryQuery.safeParse({}).success).toBe(false);
  });
});

describe('ApiError', () => {
  it('accepts codes it doesn’t know', () => {
    expect(
      ApiError.safeParse({ error: { code: 'rate_limited', message: 'Slow down' } }).success,
    ).toBe(true);
  });
});
