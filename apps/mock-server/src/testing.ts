// Builds the app for tests: one market at a fixed moment, no real time, and a record of every wait.
import type { FastifyInstance } from 'fastify';

import { buildApp, type AppOptions } from './app.ts';
import { Market } from './engine/market.ts';
import { Switches } from './dev/switches.ts';
import { Random, streamFor } from './engine/random.ts';
import { createLogger } from './log.ts';
import { loadLogos, type Logos } from './logos.ts';
import { StreamHub } from './stream.ts';
import { ANCHOR, DEFAULT_SEED, logoFilesOf, UNIVERSE } from './universe.ts';

/** The universe's icon files by id. */
export const TEST_LOGO_FILES = logoFilesOf(UNIVERSE);

let sharedLogos: Logos | undefined;

/** The universe's icon files, loaded once per test file. */
export function testLogos(): Logos {
  sharedLogos ??= loadLogos(TEST_LOGO_FILES.values());
  return sharedLogos;
}

/** A moment off every grid, about four weeks after the anchor. */
export const TEST_NOW = Date.UTC(2026, 10, 27, 14, 2, 17, 250);

let shared: Market | undefined;

/** The default market at `TEST_NOW`, built once per test file. */
export function testMarket(): Market {
  shared ??= new Market({
    universe: UNIVERSE,
    seed: DEFAULT_SEED,
    anchor: ANCHOR,
    tickRate: 1,
    now: TEST_NOW,
  });
  return shared;
}

/** Chaos options with a seeded stream, for hubs built in tests. */
export function testChaos(seed = 1, dropRate = 0.05) {
  return { disconnectMs: 30_000, dropRate, random: new Random(streamFor(seed, 'chaos')) };
}

export type TestApp = {
  readonly app: FastifyInstance;
  readonly hub: StreamHub;
  readonly switches: Switches;
  /** Every wait the app asked for, in milliseconds, in order. */
  readonly waits: number[];
  readonly lines: string[];
};

export function testApp(overrides: Partial<AppOptions> = {}): TestApp {
  const waits: number[] = [];
  const lines: string[] = [];
  const log = createLogger('debug', (line) => lines.push(line));
  const market = overrides.market ?? testMarket();
  const clock = overrides.clock ?? (() => TEST_NOW);
  const switches = overrides.switches ?? new Switches();
  const hub =
    overrides.hub ??
    new StreamHub({
      market,
      clock,
      log,
      switches,
      chaos: testChaos(),
    });
  const app = buildApp({
    log,
    hub,
    switches,
    market,
    clock,
    latency: () => 0,
    sleep: async (milliseconds) => {
      waits.push(milliseconds);
    },
    logoFiles: TEST_LOGO_FILES,
    logos: testLogos(),
    ...overrides,
  });
  return { app, hub, switches, waits, lines };
}
