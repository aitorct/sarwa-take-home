// The company icons, as record 0013 describes: one square, opaque 256-pixel PNG per company in
// logos/, named with its content's hash, so a changed icon reaches the app under a new URL while
// caches keep the current one indefinitely. logos/SOURCES.md records where each one came from.
import { readFileSync } from 'node:fs';

import type { FastifyInstance, FastifyRequest } from 'fastify';

import { targetsFor, type Switches } from './dev/switches.ts';
import { apiError } from './errors.ts';

/** Where the icon files live, beside src/. */
export const LOGO_DIR = new URL('../logos/', import.meta.url);

/** An icon's file name: the asset's id, then the first 8 hex digits of its SHA-256. */
export const LOGO_FILE = /^[A-Z0-9-]{1,20}-[0-9a-f]{8}\.png$/;

/** The served icons by file name. Only files an asset names are loaded, so nothing else is served. */
export type Logos = ReadonlyMap<string, Buffer>;

/** Reads each named icon once, at startup. */
export function loadLogos(files: Iterable<string>, dir: URL = LOGO_DIR): Logos {
  const logos = new Map<string, Buffer>();
  for (const file of files) {
    if (!LOGO_FILE.test(file)) throw new Error(`${file} isn't a hashed icon name`);
    logos.set(file, readFileSync(new URL(file, dir)));
  }
  return logos;
}

// A host with an optional port, as browsers send it: a name or an IPv4 address, or a bracketed IPv6
// address. Anything else gets no URL, so the app shows the monogram rather than a broken image.
const HOST = /^([A-Za-z0-9.-]+|\[[0-9A-Fa-f:.]+\])(:\d{1,5})?$/;

/**
 * An icon's absolute URL from the request's own scheme and host, so the iOS simulator's
 * `localhost` and the Android emulator's `10.0.2.2` each get an address they can reach, as a real
 * API returns a CDN's address.
 */
export function logoUrl(request: FastifyRequest, file: string): string | undefined {
  const host = request.host;
  if (!HOST.test(host)) return undefined;
  return `${request.protocol}://${host}/logos/${file}`;
}

export type LogoOptions = {
  readonly logos: Logos;
  readonly switches: Switches;
  readonly sleep: (milliseconds: number) => Promise<void>;
};

/**
 * `GET /logos/:file`, outside the asset routes' scope, so icons skip the API's latency and its
 * `no-store` header. The `logos` switch target delays or fails them.
 */
export function logoRoutes(app: FastifyInstance, { logos, switches, sleep }: LogoOptions): void {
  void app.register(async (scope) => {
    scope.addHook('onRequest', async (_request, reply) => {
      const targets = targetsFor('logos');
      const delay = switches.delayFor(targets);
      if (delay > 0) await sleep(delay);
      if (switches.fails(targets)) {
        return reply
          .code(503)
          .send(apiError('unavailable', `A simulated failure, from ${switches.describe()}`));
      }
      return undefined;
    });

    scope.get<{ Params: { file: string } }>('/logos/:file', async (request, reply) => {
      const body = logos.get(request.params.file);
      if (!body) {
        return reply.code(404).send(apiError('not_found', `No logo named ${request.params.file}`));
      }
      return (
        reply
          .header('content-type', 'image/png')
          // The name changes with the content, so a cached icon never goes out of date.
          .header('cache-control', 'public, max-age=31536000, immutable')
          .send(body)
      );
    });
  });
}
