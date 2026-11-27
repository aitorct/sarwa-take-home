import { fastify, type FastifyInstance } from 'fastify';

import { apiError } from './errors.ts';
import type { Logger } from './log.ts';
import { assetRoutes, type RestOptions } from './rest.ts';

export type AppOptions = RestOptions & {
  readonly log: Logger;
};

/**
 * The server's routes and socket, for `main.ts` and for tests, which call it through Fastify's
 * `inject`. Each plan task adds what its feature needs to the options.
 */
export function buildApp({ log, ...rest }: AppOptions): FastifyInstance {
  // Fastify's own JSON logger stays off; the server prints readable lines through `log`.
  const app = fastify({ logger: false });

  app.addHook('onResponse', async (request, reply) => {
    log.debug(
      `${request.method} ${request.url} ${reply.statusCode} ${Math.round(reply.elapsedTime)} ms`,
    );
  });

  app.get('/health', async () => ({ status: 'ok' }));
  assetRoutes(app, rest);

  // Fastify's default not-found and error bodies don't match the API's, so both answer with it.
  app.setNotFoundHandler((request, reply) => {
    void reply
      .code(404)
      .send(apiError('not_found', `No route for ${request.method} ${request.url}`));
  });
  app.setErrorHandler((error: { statusCode?: number; message: string }, request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) {
      log.error(`${request.method} ${request.url}: ${error.message}`);
      void reply.code(status).send(apiError('unavailable', 'The server failed to answer'));
      return;
    }
    void reply.code(status).send(apiError('invalid_request', error.message));
  });

  return app;
}
