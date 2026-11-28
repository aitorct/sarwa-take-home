import fastifyWebsocket from '@fastify/websocket';
import { fastify, type FastifyInstance, type FastifyReply } from 'fastify';

import { controlRoutes } from './dev/control.ts';
import { targetsFor } from './dev/switches.ts';
import { apiError } from './errors.ts';
import type { Logger } from './log.ts';
import { logoRoutes, type Logos } from './logos.ts';
import { assetRoutes, type RestOptions } from './rest.ts';
import { MAX_MESSAGE_BYTES, type StreamHub } from './stream.ts';

export type AppOptions = RestOptions & {
  readonly log: Logger;
  readonly hub: StreamHub;
  /** The icon files the logo route serves, loaded at startup. */
  readonly logos: Logos;
};

/**
 * The server's routes and socket, for `main.ts` and for tests, which call it through Fastify's
 * `inject`.
 */
export function buildApp({ log, hub, logos, ...rest }: AppOptions): FastifyInstance {
  const { switches, sleep } = rest;
  const app = fastify({
    // Fastify's own JSON logger stays off; the server prints readable lines through `log`.
    logger: false,
    // A URL Fastify can't route, such as a badly encoded or very long asset id, names no asset.
    frameworkErrors: (_error, request, reply) => {
      // Fastify types this reply for any route's schema; this answer needs none.
      void (reply as FastifyReply)
        .code(404)
        .send(apiError('not_found', `No route for ${request.method} ${request.url}`));
    },
    // Closing drops open requests at once, such as one waiting out a long DELAY.
    forceCloseConnections: true,
  });

  app.addHook('onResponse', async (request, reply) => {
    log.debug(
      `${request.method} ${request.url} ${reply.statusCode} ${Math.round(reply.elapsedTime)} ms`,
    );
  });

  app.get('/health', async () => ({ status: 'ok' }));
  assetRoutes(app, rest);
  logoRoutes(app, { logos, switches, sleep });

  // The socket. A message over 64 KB closes the connection with code 1009, through ws's maxPayload.
  void app.register(fastifyWebsocket, { options: { maxPayload: MAX_MESSAGE_BYTES } });
  void app.register(async (scope) => {
    scope.get(
      '/stream',
      {
        websocket: true,
        // DELAY=stream holds the upgrade, and FAIL=stream refuses it, before the socket opens.
        onRequest: async (_request, reply) => {
          const targets = targetsFor('stream');
          const delay = switches.delayFor(targets);
          if (delay > 0) await sleep(delay);
          if (switches.fails(targets)) {
            log.info(`Refused a socket, from ${switches.describe()}`);
            return reply
              .code(503)
              .send(apiError('unavailable', `A simulated failure, from ${switches.describe()}`));
          }
          return undefined;
        },
      },
      (socket) => hub.attach(socket),
    );
  });

  controlRoutes(app, { switches, hub, log });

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
