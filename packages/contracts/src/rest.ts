import { z } from 'zod';

import { AssetId, MarketAsset } from './asset.ts';
import { hasPrecision } from './decimal.ts';
import { HistoryPoint, Range, SampledSeries } from './history.ts';
import { Quote } from './quote.ts';

type RefinementContext = {
  addIssue: (issue: { code: 'custom'; message: string; path: PropertyKey[] }) => void;
};

const QUOTE_PRICES = ['price', 'reference24h', 'high24h', 'low24h'] as const;

/** Checks that a quote belongs to its asset and that its prices carry the asset's decimals. */
function checkQuote(
  asset: { id: string; precision: number; quote: Quote },
  context: RefinementContext,
): void {
  if (asset.quote.id !== asset.id) {
    context.addIssue({
      code: 'custom',
      message: 'The quote belongs to another asset',
      path: ['quote', 'id'],
    });
  }
  for (const field of QUOTE_PRICES) {
    if (!hasPrecision(asset.quote[field], asset.precision)) {
      context.addIssue({
        code: 'custom',
        message: `A price carries exactly ${asset.precision} decimals`,
        path: ['quote', field],
      });
    }
  }
}

// Precision is checked on these outer schemas, because Zod 4 can't pick or omit from a refined object.

/** One row of `GET /assets`: the asset, its quote and its 1D sparkline. */
export const AssetListItem = MarketAsset.extend({
  quote: Quote,
  sparkline: SampledSeries,
}).superRefine((item, context) => {
  checkQuote(item, context);
  item.sparkline.points.forEach((point, index) => {
    if (!hasPrecision(point, item.precision)) {
      context.addIssue({
        code: 'custom',
        message: `A price carries exactly ${item.precision} decimals`,
        path: ['sparkline', 'points', index],
      });
    }
  });
});
export type AssetListItem = z.infer<typeof AssetListItem>;

/** `GET /assets`: every asset, ordered by market cap as of the response. */
export const AssetListResponse = z.object({ assets: z.array(AssetListItem) });
export type AssetListResponse = z.infer<typeof AssetListResponse>;

/**
 * A language tag, such as `en`, `ar`, `es-MX` or `ar-u-nu-latn`: a two- or three-letter language
 * subtag, then optional subtags such as a region or an extension, in any case, as BCP 47 allows. An
 * open string, so a server that adds a language never fails a payload.
 */
export const LanguageTag = z
  .string()
  .regex(/^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$/, 'A language tag starts with a language subtag');
export type LanguageTag = z.infer<typeof LanguageTag>;

/**
 * `GET /assets/:id`: the asset, its description and its quote. The description comes in the best
 * language the request's `Accept-Language` allows, English otherwise, and `descriptionLanguage`
 * says which (record 0015). A missing or malformed language reads as English, the language
 * descriptions have always come in, so it never drops the detail.
 */
export const AssetDetail = MarketAsset.extend({
  description: z.string().min(1),
  descriptionLanguage: LanguageTag.catch('en'),
  quote: Quote,
}).superRefine(checkQuote);
export type AssetDetail = z.infer<typeof AssetDetail>;

/** `GET /assets/:id/history?range=…`: points in time order, ending at the current price. */
export const HistoryResponse = z
  .object({
    id: AssetId,
    range: Range,
    points: z.array(HistoryPoint).min(2),
  })
  .refine(
    (history) =>
      history.points.every(
        (point, index, points) => index === 0 || points[index - 1]!.ts < point.ts,
      ),
    'History points are in time order',
  );
export type HistoryResponse = z.infer<typeof HistoryResponse>;

/** The query string of `GET /assets/:id/history`. */
export const HistoryQuery = z.object({ range: Range });
export type HistoryQuery = z.infer<typeof HistoryQuery>;

/** Error codes the REST API answers with; an app treats an unknown code as a generic failure. */
export const API_ERROR_CODES = [
  'not_found',
  'invalid_range',
  'invalid_request',
  'unavailable',
] as const;
export type KnownApiErrorCode = (typeof API_ERROR_CODES)[number];

/** Every REST error. `message` is English, for logs, and never shown. */
export const ApiError = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;
