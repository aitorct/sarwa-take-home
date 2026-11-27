import { z } from 'zod';

import { AssetId } from './asset.ts';
import { compareDecimals, Price } from './decimal.ts';

/** Milliseconds since the Unix epoch, set by the server. */
export const Timestamp = z.int().min(0);
export type Timestamp = z.infer<typeof Timestamp>;

/**
 * A full 24-hour ticker: the last price and its time, with the 24-hour reference, high, low and
 * volume. The same shape travels in the list, the detail, snapshots and quote frames.
 */
export const Quote = z
  .object({
    id: AssetId,
    price: Price,
    ts: Timestamp,
    /** The price at the start of the 24-hour window, the 1D history's first point. */
    reference24h: Price,
    /** The time of `reference24h`; it moves forward every 5 minutes. */
    reference24hTs: Timestamp,
    high24h: Price,
    low24h: Price,
    volume24h: z.int().min(0),
  })
  .refine(
    (quote) =>
      compareDecimals(quote.low24h, quote.price) <= 0 &&
      compareDecimals(quote.price, quote.high24h) <= 0,
    'The price lies between the 24-hour low and high',
  )
  .refine(
    (quote) =>
      compareDecimals(quote.low24h, quote.reference24h) <= 0 &&
      compareDecimals(quote.reference24h, quote.high24h) <= 0,
    'The reference lies between the 24-hour low and high',
  )
  .refine((quote) => quote.reference24hTs <= quote.ts, 'The reference comes before the last price');
export type Quote = z.infer<typeof Quote>;
