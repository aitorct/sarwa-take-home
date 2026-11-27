// The control routes: read and replace the switches, and drop every socket, while the server runs.
// They answer only the machine the server runs on, and stay out of contracts, as plan 002 asked.
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

import { apiError } from '../errors.ts';
import type { Logger } from '../log.ts';
import type { StreamHub } from '../stream.ts';
import { SwitchValues, type Switches } from './switches.ts';

/** Whether an address is the machine itself. IPv4 addresses can arrive in IPv6 form. */
export function isLoopback(address: string): boolean {
  const normalized = address.startsWith('::ffff:') ? address.slice('::ffff:'.length) : address;
  return normalized === '127.0.0.1' || normalized === '::1';
}

export type ControlOptions = {
  readonly switches: Switches;
  readonly hub: StreamHub;
  readonly log: Logger;
};

export function controlRoutes(app: FastifyInstance, { switches, hub, log }: ControlOptions): void {
  void app.register(async (scope) => {
    scope.addHook('onRequest', async (request, reply) => {
      if (!isLoopback(request.ip)) {
        return reply
          .code(403)
          .send(
            apiError('forbidden', 'The control routes answer only the machine the server runs on'),
          );
      }
      // A JSON body, which a web page can't send to another origin without asking first.
      const reads = request.method === 'GET' || request.method === 'HEAD';
      if (!reads && !request.headers['content-type']?.startsWith('application/json')) {
        return reply
          .code(415)
          .send(apiError('invalid_request', 'The control routes take a JSON body'));
      }
      return undefined;
    });

    scope.get('/dev/switches', async () => switches.values);

    scope.put('/dev/switches', async (request, reply) => {
      const result = SwitchValues.safeParse(request.body);
      if (!result.success) {
        return reply.code(400).send(apiError('invalid_request', z.prettifyError(result.error)));
      }
      switches.replace(result.data);
      const described = switches.describe();
      if (described) log.warn(`Switches changed: ${described}`);
      else log.info('Switches cleared');
      return switches.values;
    });

    scope.post('/dev/disconnect', async (request, reply) => {
      if (
        typeof request.body !== 'object' ||
        request.body === null ||
        Array.isArray(request.body)
      ) {
        return reply
          .code(400)
          .send(apiError('invalid_request', 'The body is a JSON object, such as {}'));
      }
      const dropped = hub.dropAll();
      log.info(`Dropped ${dropped} ${dropped === 1 ? 'socket' : 'sockets'} on request`);
      return { dropped };
    });
  });
}
