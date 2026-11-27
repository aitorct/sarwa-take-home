// Builds the app for tests: one market at a fixed moment, no real time, and a record of every wait.
import type { FastifyInstance } from 'fastify';

import { buildApp, type AppOptions } from './app.ts';
import { Market } from './engine/market.ts';
import { createLogger } from './log.ts';
import { ANCHOR, DEFAULT_SEED, UNIVERSE } from './universe.ts';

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

export type TestApp = {
  readonly app: FastifyInstance;
  /** Every wait the app asked for, in milliseconds, in order. */
  readonly waits: number[];
  readonly lines: string[];
};

export function testApp(overrides: Partial<AppOptions> = {}): TestApp {
  const waits: number[] = [];
  const lines: string[] = [];
  const app = buildApp({
    log: createLogger('debug', (line) => lines.push(line)),
    market: testMarket(),
    clock: () => TEST_NOW,
    latency: () => 0,
    sleep: async (milliseconds) => {
      waits.push(milliseconds);
    },
    ...overrides,
  });
  return { app, waits, lines };
}
