// Calls the mock server's control routes, the ones `pnpm market` uses, so a flow can reach a
// server state and put it back without restarting the server (plan 010, Decision 4). The routes
// answer only requests from the machine the server runs on, as the flows' scripts do.
// MARKET_URL points the scripts at a server on another port, such as http://localhost:4001.

import { existsSync } from 'node:fs';

const localEnv = new URL('../../.env.local', import.meta.url);
if (existsSync(localEnv)) process.loadEnvFile(localEnv);

const base = process.env.MARKET_URL ?? 'http://localhost:4000';

/**
 * Sends one request to a control route and returns its JSON answer. Throws when the server is
 * unreachable or answers with an error, which fails the flow's `script:` step.
 */
export async function call(method, path, body) {
  let response;
  try {
    response = await fetch(new URL(path, base), {
      method,
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    throw new Error(`The mock server at ${base} isn't reachable; start it with pnpm server`, {
      cause: error,
    });
  }
  const text = await response.text();
  if (!response.ok) throw new Error(`${method} ${path} answered ${response.status}: ${text}`);
  return text ? JSON.parse(text) : undefined;
}

/** Replaces every switch, as `pnpm market switches '<json>'` does; anything left out is off. */
export async function setSwitches(values) {
  const switches = await call('PUT', '/dev/switches', values);
  process.stdout.write(`Switches: ${JSON.stringify(switches)}\n`);
}

/** Drops every socket, as a lost network would, as `pnpm market disconnect` does. */
export async function disconnect() {
  const { dropped } = await call('POST', '/dev/disconnect', {});
  process.stdout.write(`Dropped ${dropped} socket${dropped === 1 ? '' : 's'}\n`);
}
