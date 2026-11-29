// One valid example of every payload and message, checked against the schemas by this package's
// tests, so tests in every package start from payloads known to be valid.
import type { MarketAsset } from './asset.ts';
import type {
  AssetDetail,
  AssetListItem,
  AssetListResponse,
  ApiError,
  HistoryResponse,
} from './rest.ts';
import type { Quote } from './quote.ts';
import type {
  ErrorMessage,
  HeartbeatMessage,
  QuotesMessage,
  SnapshotMessage,
  SubscribeMessage,
  UnsubscribeMessage,
} from './socket.ts';

/** 2026-11-27T12:00:00Z, the moment the fixtures describe. */
export const FIXTURE_NOW = 1_795_780_800_000;

const asset: MarketAsset = {
  id: 'AAPL',
  symbol: 'AAPL',
  name: 'Apple Inc.',
  assetClass: 'stock',
  currency: 'USD',
  precision: 2,
  sector: 'technology',
  marketCap: '2808173200000',
  logoUrl: 'http://localhost:4000/logos/AAPL-1a2b3c4d.png',
};

export const quote: Quote = {
  id: 'AAPL',
  price: '189.23',
  ts: FIXTURE_NOW - 1_750,
  reference24h: '187.50',
  reference24hTs: FIXTURE_NOW - 86_400_000,
  high24h: '190.10',
  low24h: '186.95',
  volume24h: 48_213_900,
};

export const assetListItem: AssetListItem = {
  ...asset,
  quote,
  sparkline: {
    start: quote.reference24hTs + 1_200_000,
    step: 1_200_000,
    points: ['187.62', '188.04', '189.11'],
  },
};

export const assetListResponse: AssetListResponse = { assets: [assetListItem] };

export const assetDetail: AssetDetail = {
  ...asset,
  description: 'Designs the iPhone, the Mac and the services that run on them.',
  descriptionLanguage: 'en',
  quote,
};

export const historyResponse: HistoryResponse = {
  id: 'AAPL',
  range: '1D',
  points: [
    { ts: quote.reference24hTs, price: '187.50' },
    { ts: FIXTURE_NOW - 43_200_000, price: '190.10' },
    { ts: FIXTURE_NOW, price: '189.23' },
  ],
};

export const apiError: ApiError = {
  error: { code: 'not_found', message: 'No asset with the id ZZZZ' },
};

export const subscribeMessage: SubscribeMessage = {
  v: 1,
  type: 'subscribe',
  ids: ['AAPL', 'MSFT'],
};

export const unsubscribeMessage: UnsubscribeMessage = { v: 1, type: 'unsubscribe', ids: ['MSFT'] };

export const snapshotMessage: SnapshotMessage = { v: 1, type: 'snapshot', quotes: [quote] };

export const quotesMessage: QuotesMessage = {
  v: 1,
  type: 'quotes',
  quotes: [{ ...quote, price: '189.24', ts: FIXTURE_NOW - 250, volume24h: 48_214_000 }],
};

export const heartbeatMessage: HeartbeatMessage = { v: 1, type: 'heartbeat', ts: FIXTURE_NOW };

export const errorMessage: ErrorMessage = {
  v: 1,
  type: 'error',
  code: 'unknown_asset',
  message: 'No asset with these ids',
  ids: ['ZZZZ'],
};

export const biggestMovesSnapshot = {
  v: 1,
  type: 'biggest_moves',
  kind: 'snapshot',
  requestId: 7,
  rise: 'AAPL',
  fall: null,
} as const;
