import { z } from 'zod';

import { WholeAmount } from './decimal.ts';

/** A stable asset id, uppercase and URL-safe, such as `AAPL` or `BRK-B`. Separate from the symbol. */
export const AssetId = z
  .string()
  .regex(/^[A-Z0-9-]{1,20}$/, 'An asset id is uppercase and URL-safe');
export type AssetId = z.infer<typeof AssetId>;

// Sets that grow are open strings, so a value an older app doesn't know never fails a payload.
// Their known values are exported for the app's catalogs and exhaustive handling.
const Code = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'A code is lowercase, with hyphens');

/** Asset classes the API serves today; a new one is new data, not a new endpoint. */
export const ASSET_CLASSES = ['stock'] as const;
export type KnownAssetClass = (typeof ASSET_CLASSES)[number];

/** The 11 GICS sectors, as codes the app translates. */
export const SECTORS = [
  'technology',
  'communication-services',
  'consumer-discretionary',
  'consumer-staples',
  'health-care',
  'financials',
  'energy',
  'industrials',
  'materials',
  'real-estate',
  'utilities',
] as const;
export type KnownSector = (typeof SECTORS)[number];

/** What every payload says about an asset. `marketCap` is in whole units of `currency`, as of the response. */
export const MarketAsset = z.object({
  id: AssetId,
  symbol: z.string().min(1),
  name: z.string().min(1),
  assetClass: Code,
  currency: z.string().regex(/^[A-Z]{3}$/, 'A currency is an ISO 4217 code'),
  precision: z.int().min(0).max(18),
  sector: Code,
  marketCap: WholeAmount,
});
export type MarketAsset = z.infer<typeof MarketAsset>;
