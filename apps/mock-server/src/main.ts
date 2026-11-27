// Starts the mock server: reads the flags, listens, prints where to reach it, and closes cleanly.
import { existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { PROTOCOL_VERSION } from '@markets/contracts';

import { buildApp } from './app.ts';
import { ConfigError, readConfig, type Config } from './config.ts';
import { Switches } from './dev/switches.ts';
import { Market } from './engine/market.ts';
import { Random, streamFor } from './engine/random.ts';
import { createLatency } from './latency.ts';
import { banner, createLogger, networkAddresses } from './log.ts';
import { startHub, StreamHub } from './stream.ts';
import { ANCHOR, UNIVERSE } from './universe.ts';

function loadConfig(): Config {
  // Local flags in apps/mock-server/.env, when the file exists. Flags set in the shell win.
  const envFile = fileURLToPath(new URL('../.env', import.meta.url));
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  try {
    return readConfig(process.env);
  } catch (error) {
    if (error instanceof ConfigError) {
      process.stderr.write(`${error.message}\n`);
      process.exit(1);
    }
    throw error;
  }
}

const config = loadConfig();
const log = createLogger(config.logLevel);

const started = performance.now();
const clock = () => Date.now();
const market = new Market({
  universe: UNIVERSE,
  seed: config.seed,
  anchor: ANCHOR,
  tickRate: config.tickRate,
  now: clock(),
});
log.debug(`Market ready in ${Math.round(performance.now() - started)} ms`);

const switches = new Switches(config.switches);
// The hub's frames move the market forward, so its storage stays bounded.
const hub = new StreamHub({
  market,
  clock,
  log,
  switches,
  chaos: { ...config.chaos, random: new Random(streamFor(config.seed, 'chaos')) },
});
const stopHub = startHub(hub, {
  every: (milliseconds, task) => {
    const timer = setInterval(task, milliseconds);
    return () => clearInterval(timer);
  },
});

const app = buildApp({
  log,
  hub,
  market,
  clock,
  switches,
  latency: createLatency(config.latencyMs, config.seed),
  sleep: (milliseconds) => sleep(milliseconds),
});

try {
  await app.listen({ port: config.port, host: config.host });
} catch (error) {
  if ((error as NodeJS.ErrnoException).code === 'EADDRINUSE') {
    log.error(
      `Port ${config.port} is in use. Choose another with PORT, such as PORT=${config.port + 1} pnpm server.`,
    );
    process.exit(1);
  }
  throw error;
}

process.stdout.write(
  banner({
    port: config.port,
    host: config.host,
    protocolVersion: PROTOCOL_VERSION,
    changed: config.changed,
    addresses: networkAddresses(),
    seed: config.seed,
    switches: switches.describe(),
  }),
);

// A client that never answers the close, such as an emulator in airplane mode, is dropped after a
// moment, and the process exits even if something still holds it.
const SHUTDOWN_GRACE_MS = 1000;

let closing = false;
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  // on, not once: Ctrl+C under node --watch can deliver the signal twice, and the guard absorbs it.
  process.on(signal, () => {
    if (closing) return;
    closing = true;
    log.info('Shutting down');
    stopHub();
    hub.closeAll(1001, 'The server is shutting down');
    setTimeout(() => hub.dropAll(), SHUTDOWN_GRACE_MS).unref();
    setTimeout(() => process.exit(0), 3 * SHUTDOWN_GRACE_MS).unref();
    void app.close().then(() => process.exit(0));
  });
}
