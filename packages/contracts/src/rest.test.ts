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
    const parsed = MarketAsset.parse({ ...assetListItem, exchange: 'XNAS' });
    expect(parsed).not.toHaveProperty('exchange');
  });
});

describe('logoUrl', () => {
  const withLogo = (logoUrl: unknown) => AssetListItem.safeParse({ ...assetListItem, logoUrl });

  it('is optional', () => {
    const { logoUrl: _, ...withoutLogo } = assetListItem;
    const parsed = AssetListItem.parse(withoutLogo);
    expect(parsed.logoUrl).toBeUndefined();
  });

  it('keeps an absolute http or https URL, with a port, a path and a query', () => {
    for (const url of [
      'http://10.0.2.2:4000/logos/AAPL-1a2b3c4d.png',
      'https://cdn.example.com/logos/aapl.png?v=2',
      'http://localhost:4000/logos/BRK-B-0f9e8d7c.png',
      'https://[::1]:4000/logos/x.png',
    ]) {
      const parsed = withLogo(url);
      expect(parsed.success).toBe(true);
      expect(parsed.data?.logoUrl).toBe(url);
    }
  });

  it('drops a URL that isn’t absolute http or https, and keeps the asset', () => {
    for (const url of [
      '/logos/AAPL-1a2b3c4d.png',
      'logos/AAPL.png',
      'ftp://example.com/aapl.png',
      'javascript:alert(1)',
      'file:///etc/hosts',
      'http://',
      'https:///aapl.png',
      'http://user:secret@example.com/aapl.png',
      'https://example.com/a b.png',
      `https://example.com/${'a'.repeat(2048)}.png`,
      '',
      42,
      null,
    ]) {
      const parsed = withLogo(url);
      expect(parsed.success).toBe(true);
      expect(parsed.data?.logoUrl).toBeUndefined();
      expect(parsed.data?.id).toBe('AAPL');
    }
  });

  it('drops a bad URL in a list without dropping its asset or the list', () => {
    const parsed = AssetListResponse.parse({
      assets: [{ ...assetListItem, logoUrl: 'not a url' }],
    });
    expect(parsed.assets).toHaveLength(1);
    expect(parsed.assets[0]?.logoUrl).toBeUndefined();
  });

  it('carries over to the detail', () => {
    expect(AssetDetail.parse(assetDetail).logoUrl).toBe(assetDetail.logoUrl);
  });
});

describe('descriptionLanguage', () => {
  const withLanguage = (descriptionLanguage: unknown) =>
    AssetDetail.safeParse({ ...assetDetail, descriptionLanguage });

  it('keeps a language tag in any case, with or without a region or an extension', () => {
    for (const tag of [
      'en',
      'es',
      'ar',
      'AR',
      'es-MX',
      'ar-AE',
      'ar-u-nu-latn',
      'zh-Hant-TW',
      'fil',
    ]) {
      const parsed = withLanguage(tag);
      expect(parsed.success).toBe(true);
      expect(parsed.data?.descriptionLanguage).toBe(tag);
    }
  });

  it('reads a missing language as English, the language descriptions always came in', () => {
    const { descriptionLanguage: _, ...withoutLanguage } = assetDetail;
    expect(AssetDetail.parse(withoutLanguage).descriptionLanguage).toBe('en');
  });

  it('reads a malformed language as English, and keeps the detail', () => {
    for (const tag of ['', 'Arabic', 'e', 'en_US', 'en-', 'en--US', 42, null]) {
      const parsed = withLanguage(tag);
      expect(parsed.success).toBe(true);
      expect(parsed.data?.descriptionLanguage).toBe('en');
      expect(parsed.data?.description).toBe(assetDetail.description);
    }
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
