import type { Quote } from '@markets/contracts';

/** A stock's displayed 24-hour change, in hundredths of a percent, such as 315 for +3.15%. */
export type Mover = Readonly<{ id: string; hundredths: number }>;

/** The stock a tile shows. */
export type Leader = Readonly<{
  id: string;
  /** When it took the tile, on the clock the tracker was given. */
  since: number;
  /** It took the tile from a snapshot, a REST payload, a new reference or the first pick: no fade. */
  instant: boolean;
}>;

export type Leaders = Readonly<{ rise: Leader | undefined; fall: Leader | undefined }>;

export const NO_LEADERS: Leaders = Object.freeze({ rise: undefined, fall: undefined });

/** A challenger takes a tile only when it beats the leader by more than 0.05 percentage points. */
export const MOVE_MARGIN = 5;

export type PickOptions = {
  /** How long a stock keeps a tile before a challenger can take it, in milliseconds. */
  holdMs: number;
  /** In hundredths of a percent; `MOVE_MARGIN` by default. */
  margin?: number;
  /** Ignore the hold and the margin, as for a snapshot. */
  instant?: boolean;
};

/** Whether `a` leads `b` on a side: a larger rise or a deeper fall, ties broken by id. */
function leads(a: Mover, b: Mover, sign: 1 | -1): boolean {
  const difference = (a.hundredths - b.hundredths) * sign;
  return difference > 0 || (difference === 0 && a.id < b.id);
}

function pickSide(
  movers: readonly Mover[],
  shown: Leader | undefined,
  now: number,
  sign: 1 | -1,
  { holdMs, margin = MOVE_MARGIN, instant = false }: PickOptions,
): Leader | undefined {
  let best: Mover | undefined;
  let current: Mover | undefined;
  for (const mover of movers) {
    // Only a rise above 0.00% can lead the rises, and only a fall below it the falls.
    if (mover.hundredths * sign <= 0) continue;
    if (mover.id === shown?.id) current = mover;
    if (!best || leads(mover, best, sign)) best = mover;
  }
  if (!best) return undefined;
  if (best.id === shown?.id) return shown;
  // A leader that left its side or the list, or a snapshot's change, is replaced at once.
  if (!shown || !current || instant) return { id: best.id, since: now, instant };
  if (now - shown.since < holdMs) return shown;
  if ((best.hundredths - current.hundredths) * sign > margin) {
    return { id: best.id, since: now, instant: false };
  }
  return shown;
}

/**
 * The leaders after a change: the stock with the largest displayed rise above 0.00% and the one
 * with the largest fall below it, each keeping its tile through the hold and the margin. Returns
 * `shown` itself when neither tile changes.
 */
export function pickMoves(
  movers: readonly Mover[],
  shown: Leaders,
  now: number,
  options: PickOptions,
): Leaders {
  const rise = pickSide(movers, shown.rise, now, 1, options);
  const fall = pickSide(movers, shown.fall, now, -1, options);
  return rise === shown.rise && fall === shown.fall ? shown : { rise, fall };
}

/** Prices from the engine share the asset's precision. Round the exact ratio half away from zero. */
export function displayedChange(quote: Quote): number {
  const price = BigInt(quote.price.replace('.', ''));
  const base = BigInt(quote.reference24h.replace('.', ''));
  if (base === 0n) return 0;
  const scaled = (price - base) * 10_000n;
  return Number((scaled + (scaled < 0n ? -base : base) / 2n) / base);
}
