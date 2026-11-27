import { z } from 'zod';

import { DEFAULT_SEED } from './universe.ts';

// The server's environment flags. They are the mock server's own, so their schema stays here,
// out of contracts. Each plan task adds the flags its feature reads.
const Flags = z.object({
  PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
  HOST: z.string().min(1).default('0.0.0.0'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'silent']).default('info'),
  // The market: the same seed gives the same prices at the same moment on every machine.
  SEED: z.coerce.number().int().default(DEFAULT_SEED),
  // Multiplies how often prices tick, for the headroom run; history doesn't change with it.
  TICK_RATE: z.coerce.number().positive().max(20).default(1),
  // Each REST response waits between half and one and a half times this, as on a phone network.
  LATENCY_MS: z.coerce.number().int().min(0).max(10_000).default(150),
});

type FlagValues = z.infer<typeof Flags>;
export type LogLevel = FlagValues['LOG_LEVEL'];

export type Config = {
  readonly port: number;
  readonly host: string;
  readonly logLevel: LogLevel;
  readonly seed: number;
  readonly tickRate: number;
  readonly latencyMs: number;
  /** Every flag set to something other than its default, as `NAME=value`, for the banner. */
  readonly changed: readonly string[];
};

export class ConfigError extends Error {}

const DEFAULTS = Flags.parse({});

/** Reads the flags from the environment. Throws a `ConfigError` that names each invalid flag. */
export function readConfig(env: Record<string, string | undefined>): Config {
  // An empty value reads as unset, so `PORT= pnpm server` keeps the default.
  const present = Object.fromEntries(
    Object.keys(Flags.shape)
      .map((name) => [name, env[name]])
      .filter(([, value]) => value !== undefined && value !== ''),
  );
  const result = Flags.safeParse(present);
  if (!result.success) {
    throw new ConfigError(`Invalid flags:\n${z.prettifyError(result.error)}`);
  }
  const flags = result.data;
  const changed = (Object.keys(flags) as (keyof FlagValues)[])
    .filter((name) => flags[name] !== DEFAULTS[name])
    .map((name) => `${name}=${String(flags[name])}`);

  return {
    port: flags.PORT,
    host: flags.HOST,
    logLevel: flags.LOG_LEVEL,
    seed: flags.SEED,
    tickRate: flags.TICK_RATE,
    latencyMs: flags.LATENCY_MS,
    changed,
  };
}
