import {
  AssetId,
  HistoryQuery,
  type AssetDetail,
  type AssetListResponse,
  type HistoryResponse,
} from '@markets/contracts';
import fastifyAccepts from '@fastify/accepts';
import type { FastifyInstance, FastifyRequest } from 'fastify';

import { targetsFor, type Switches } from './dev/switches.ts';
import type { Market } from './engine/market.ts';
import { apiError } from './errors.ts';
import { logoUrl } from './logos.ts';
import { DESCRIPTION_LANGUAGES, FALLBACK_LANGUAGE, type DescriptionLanguage } from './universe.ts';

export type RestOptions = {
  readonly market: Market;
  readonly clock: () => number;
  /** How long the next response waits, in milliseconds. */
  readonly latency: () => number;
  readonly sleep: (milliseconds: number) => Promise<void>;
  readonly switches: Switches;
  /** Each asset's icon file in logos/, by id; an asset without one gets no `logoUrl`. */
  readonly logoFiles: ReadonlyMap<string, string>;
};

/** The switch targets a request to one of the asset routes matches. */
function requestTargets(request: FastifyRequest): readonly string[] {
  switch (request.routeOptions.url) {
    case '/assets':
      return targetsFor('list');
    case '/assets/:id':
      return targetsFor('detail');
    default: {
      const query = HistoryQuery.safeParse(request.query);
      return targetsFor('history', query.success ? query.data.range : undefined);
    }
  }
}

/**
 * The language a request's `Accept-Language` prefers among the descriptions', by quality, with a
 * regional tag matching its language, so `es-MX` gets Spanish. English when the header is missing,
 * a wildcard or names none of them (record 0015).
 */
function descriptionLanguage(request: FastifyRequest): DescriptionLanguage {
  const match = request.language([...DESCRIPTION_LANGUAGES]);
  return DESCRIPTION_LANGUAGES.find((language) => language === match) ?? FALLBACK_LANGUAGE;
}

/**
 * `GET /assets`, `GET /assets/:id` and `GET /assets/:id/history`, as record 0010 describes, in
 * their own scope, so the latency and the switches apply to them and not to `/health` or the
 * development routes.
 */
export function assetRoutes(
  app: FastifyInstance,
  { market, clock, latency, sleep, switches, logoFiles }: RestOptions,
): void {
  /** The asset with its icon's URL, built from the request's host, when it has an icon. */
  const withLogo = <T extends { id: string }>(request: FastifyRequest, asset: T): T => {
    const file = logoFiles.get(asset.id);
    const url = file === undefined ? undefined : logoUrl(request, file);
    return url === undefined ? asset : { ...asset, logoUrl: url };
  };

  void app.register(async (scope) => {
    void scope.register(fastifyAccepts);
    // Each response waits its latency plus any delay switched on for it, then fails if its
    // target is switched to fail.
    scope.addHook('onRequest', async (request, reply) => {
      const targets = requestTargets(request);
      await sleep(latency() + switches.delayFor(targets));
      if (switches.fails(targets)) {
        return reply
          .code(503)
          .send(apiError('unavailable', `A simulated failure, from ${switches.describe()}`));
      }
      return undefined;
    });
    // Prices change every second, so no client or proxy should keep a response.
    scope.addHook('onSend', async (_request, reply) => {
      void reply.header('cache-control', 'no-store');
    });

    /** Any id that isn't a known, visible asset, lowercase or malformed included, is simply not found. */
    const knownId = (id: string): boolean =>
      AssetId.safeParse(id).success && market.has(id) && !switches.isHidden(id);

    scope.get('/assets', async (request): Promise<AssetListResponse> => ({
      assets: market
        .list(
          clock(),
          market.ids.filter((id) => !switches.isHidden(id)),
        )
        .map((asset) => withLogo(request, asset)),
    }));

    scope.get<{ Params: { id: string } }>('/assets/:id', async (request, reply) => {
      const { id } = request.params;
      if (!knownId(id)) {
        return reply.code(404).send(apiError('not_found', `No asset with the id ${id}`));
      }
      const language = descriptionLanguage(request);
      const detail: AssetDetail = withLogo(request, market.detail(id, clock(), language));
      // The body changes with Accept-Language, which a cache keys on, and says its language.
      void reply.header('content-language', language).header('vary', 'Accept-Language');
      return detail;
    });

    scope.get<{ Params: { id: string } }>('/assets/:id/history', async (request, reply) => {
      const { id } = request.params;
      // An unknown asset answers before a bad range, so a deep link to it always opens Stocks.
      if (!knownId(id)) {
        return reply.code(404).send(apiError('not_found', `No asset with the id ${id}`));
      }
      const query = HistoryQuery.safeParse(request.query);
      if (!query.success) {
        return reply
          .code(400)
          .send(apiError('invalid_range', 'range must be one of 1D, 1W, 1M, 3M, 1Y or 5Y'));
      }
      const history: HistoryResponse = market.history(id, query.data.range, clock());
      return history;
    });
  });
}
