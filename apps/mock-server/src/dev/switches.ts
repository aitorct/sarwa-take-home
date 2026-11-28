// The development switches, from plan 002's hand-off and plan 004, Decision 8: failures, delays,
// hidden assets, a stalled socket and chaos, off by default. They are the mock server's own, so
// their schema stays here, out of contracts.
import { AssetId, RANGE_IDS, type Range } from '@markets/contracts';
import { z } from 'zod';

/**
 * What a switch can aim at: `list`, `detail`, `history` (every range), `history:<range>` (one),
 * `stream` (the socket's upgrade), `logos` (the company icons) or `*` (everything).
 */
export const Target = z
  .string()
  .regex(
    new RegExp(`^(\\*|list|detail|stream|logos|history(:(${RANGE_IDS.join('|')}))?)$`),
    'A target is list, detail, history, history:<range>, stream, logos or *',
  );
export type Target = z.infer<typeof Target>;

/** The switches as JSON, which `PUT /dev/switches` replaces whole; anything left out is off. */
export const SwitchValues = z
  .object({
    fail: z.array(Target).default([]),
    delay: z.record(Target, z.int().min(0).max(120_000)).default({}),
    hide: z.array(z.union([z.literal('*'), AssetId])).default([]),
    stall: z.boolean().default(false),
    chaos: z.boolean().default(false),
  })
  .strict();
export type SwitchValues = z.infer<typeof SwitchValues>;

export const NO_SWITCHES: SwitchValues = SwitchValues.parse({});

const list = (value: string) =>
  value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '');

/**
 * Reads the switches from their flags: `FAIL=list,history:1W`, `DELAY=list:5000,history:1D:3000`,
 * `HIDE=PLD,NEE` or `HIDE=*`, `STALL=1` and `CHAOS=1`. Returns the issues for the flags it can't read.
 */
export function switchesFromFlags(flags: {
  readonly fail: string;
  readonly delay: string;
  readonly hide: string;
  readonly stall: boolean;
  readonly chaos: boolean;
}): { readonly values?: SwitchValues; readonly issues: readonly string[] } {
  const issues: string[] = [];
  const delay: Record<string, number> = {};
  for (const entry of list(flags.delay)) {
    const split = entry.lastIndexOf(':');
    const digits = entry.slice(split + 1);
    if (split <= 0 || !/^\d+$/.test(digits)) {
      issues.push(`DELAY entry "${entry}" is <target>:<milliseconds>, such as list:5000`);
      continue;
    }
    delay[entry.slice(0, split)] = Number(digits);
  }
  const result = SwitchValues.safeParse({
    fail: list(flags.fail),
    delay,
    hide: list(flags.hide),
    stall: flags.stall,
    chaos: flags.chaos,
  });
  if (!result.success) {
    const names: Record<string, string> = { fail: 'FAIL', delay: 'DELAY', hide: 'HIDE' };
    for (const issue of result.error.issues) {
      issues.push(`${names[String(issue.path[0])] ?? String(issue.path[0])}: ${issue.message}`);
    }
  }
  return issues.length > 0 ? { issues } : { values: result.data, issues };
}

/** The targets a request matches, from the most general to the most specific. */
export function targetsFor(
  route: 'list' | 'detail' | 'history' | 'stream' | 'logos',
  range?: Range,
): readonly string[] {
  const targets = ['*', route];
  if (route === 'history' && range) targets.push(`history:${range}`);
  return targets;
}

/** The switches as they stand, changed by the control route while the server runs. */
export class Switches {
  #values: SwitchValues;

  constructor(values: SwitchValues = NO_SWITCHES) {
    this.#values = values;
  }

  get values(): SwitchValues {
    return this.#values;
  }

  replace(values: SwitchValues): void {
    this.#values = values;
  }

  /** Whether any of the targets is switched to fail. */
  fails(targets: readonly string[]): boolean {
    return targets.some((target) => this.#values.fail.includes(target));
  }

  /** The longest delay switched on for any of the targets. */
  delayFor(targets: readonly string[]): number {
    return Math.max(0, ...targets.map((target) => this.#values.delay[target] ?? 0));
  }

  isHidden(id: string): boolean {
    return this.#values.hide.includes('*') || this.#values.hide.includes(id);
  }

  get stall(): boolean {
    return this.#values.stall;
  }

  get chaos(): boolean {
    return this.#values.chaos;
  }

  /** The switches that are on, as flags, such as `FAIL=list STALL=1`, or nothing when all are off. */
  describe(): string {
    const { fail, delay, hide, stall, chaos } = this.#values;
    const parts: string[] = [];
    if (fail.length > 0) parts.push(`FAIL=${fail.join(',')}`);
    const delays = Object.entries(delay).map(
      ([target, milliseconds]) => `${target}:${milliseconds}`,
    );
    if (delays.length > 0) parts.push(`DELAY=${delays.join(',')}`);
    if (hide.length > 0) parts.push(`HIDE=${hide.join(',')}`);
    if (stall) parts.push('STALL=1');
    if (chaos) parts.push('CHAOS=1');
    return parts.join(' ');
  }
}
