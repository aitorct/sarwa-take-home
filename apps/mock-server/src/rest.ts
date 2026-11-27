import {
  AssetId,
  HistoryQuery,
  type AssetDetail,
  type AssetListResponse,
  type HistoryResponse,
} from '@markets/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';

import { targetsFor, type Switches } from './dev/switches.ts';
import type { Market } from './engine/market.ts';
import { apiError } from './errors.ts';

export type RestOptions = {
  readonly market: Market;
  readonly clock: () => number;
  /** How long the next response waits, in milliseconds. */
  readonly latency: () => number;
  readonly sleep: (milliseconds: number) => Promise<void>;
  readonly switches: Switches;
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
 * `GET /assets`, `GET /assets/:id` and `GET /assets/:id/history`, as record 0010 describes, in
 * their own scope, so the latency and the switches apply to them and not to `/health` or the
 * development routes.
 */
export function assetRoutes(
  app: FastifyInstance,
  { market, clock, latency, sleep, switches }: RestOptions,
): void {
  void app.register(async (scope) => {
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

    scope.get('/assets', async (): Promise<AssetListResponse> => ({
      assets: market.list(
        clock(),
        market.ids.filter((id) => !switches.isHidden(id)),
      ),
    }));

    scope.get<{ Params: { id: string } }>('/assets/:id', async (request, reply) => {
      const { id } = request.params;
      if (!knownId(id)) {
        return reply.code(404).send(apiError('not_found', `No asset with the id ${id}`));
      }
      const detail: AssetDetail = market.detail(id, clock());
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
