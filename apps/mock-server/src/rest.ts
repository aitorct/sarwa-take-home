import {
  AssetId,
  HistoryQuery,
  type AssetDetail,
  type AssetListResponse,
  type HistoryResponse,
} from '@markets/contracts';
import type { FastifyInstance } from 'fastify';

import type { Market } from './engine/market.ts';
import { apiError } from './errors.ts';

export type RestOptions = {
  readonly market: Market;
  readonly clock: () => number;
  /** How long the next response waits, in milliseconds. */
  readonly latency: () => number;
  readonly sleep: (milliseconds: number) => Promise<void>;
};

/**
 * `GET /assets`, `GET /assets/:id` and `GET /assets/:id/history`, as record 0010 describes, in
 * their own scope, so the latency applies to them and not to `/health` or the development routes.
 */
export function assetRoutes(
  app: FastifyInstance,
  { market, clock, latency, sleep }: RestOptions,
): void {
  void app.register(async (scope) => {
    scope.addHook('onRequest', async () => {
      await sleep(latency());
    });
    // Prices change every second, so no client or proxy should keep a response.
    scope.addHook('onSend', async (_request, reply) => {
      void reply.header('cache-control', 'no-store');
    });

    /** Any id that isn't a known asset, lowercase or malformed included, is simply not found. */
    const knownId = (id: string): boolean => AssetId.safeParse(id).success && market.has(id);

    scope.get('/assets', async (): Promise<AssetListResponse> => ({
      assets: market.list(clock()),
    }));

    scope.get<{ Params: { id: string } }>('/assets/:id', async (request, reply) => {
      const { id } = request.params;
      if (!knownId(id))
        return reply.code(404).send(apiError('not_found', `No asset with the id ${id}`));
      const detail: AssetDetail = market.detail(id, clock());
      return detail;
    });

    scope.get<{ Params: { id: string } }>('/assets/:id/history', async (request, reply) => {
      const { id } = request.params;
      // An unknown asset answers before a bad range, so a deep link to it always opens Stocks.
      if (!knownId(id))
        return reply.code(404).send(apiError('not_found', `No asset with the id ${id}`));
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
