// The Biggest moves card's leaders: the listed stocks with the largest displayed 24-hour rise and
// fall, from their live quotes (plan 009, Decision 3). Once a stock takes a tile it keeps it for a
// hold, then loses it only to a stock that beats it by more than a margin, so two close stocks
// don't trade places on every tick. A leader that leaves its side of zero or the list is replaced
// at once. A change that arrives with a snapshot, a REST payload or a new 24-hour reference, whose
// headline has no `move`, applies at once too, ignoring the hold and the margin, and the card shows
// it with no fade, as prices update on a snapshot with no roll.
import { changeRatio, percentHundredths } from '@/lib/decimal';

import type { QuoteStore } from './QuoteStore';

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

/**
 * Follows `QuoteStore` for a list's ids and keeps their leaders, outside React. It recomputes one
 * stock's displayed change per headline notification and scans the rest as integers, and notifies
 * only when a tile's stock changes. It listens only while it has subscribers.
 */
export class MovesTracker {
  private readonly store: QuoteStore;
  private readonly ids: readonly string[];
  private readonly holdMs: number;
  private readonly now: () => number;
  private readonly changes = new Map<string, number>();
  private readonly listeners = new Set<() => void>();
  private stops: (() => void)[] = [];
  private leaders: Leaders = NO_LEADERS;
  private primed = false;

  constructor(store: QuoteStore, ids: readonly string[], holdMs: number, now = Date.now) {
    this.store = store;
    this.ids = ids;
    this.holdMs = holdMs;
    this.now = now;
  }

  /**
   * The current leaders. React reads them before it subscribes, so the first read picks them from
   * the quotes on hand, such as the list's, and the card shows them on its first frame.
   */
  getSnapshot = (): Leaders => {
    if (!this.primed) {
      this.primed = true;
      for (const id of this.ids) this.read(id);
      this.leaders = this.choose(true);
    }
    return this.leaders;
  };

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    if (this.listeners.size === 1) this.start();
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) this.stop();
    };
  };

  private start() {
    this.primed = true;
    for (const id of this.ids) this.read(id);
    // Picks again from the quotes on hand, at once, since they may have changed while it wasn't
    // listening.
    this.pick(true);
    this.stops = this.ids.map((id) =>
      this.store.subscribe(id, 'headline', () => {
        this.read(id);
        // A snapshot, a REST payload or a new reference has no move, and applies at once.
        this.pick(this.store.getHeadline(id)?.move === 'none');
      }),
    );
  }

  private stop() {
    for (const stop of this.stops) stop();
    this.stops = [];
  }

  private read(id: string) {
    const headline = this.store.getHeadline(id);
    const ratio = headline ? changeRatio(headline.price, headline.reference24h) : undefined;
    if (ratio === undefined) this.changes.delete(id);
    else this.changes.set(id, percentHundredths(ratio));
  }

  private choose(instant: boolean): Leaders {
    const movers: Mover[] = [];
    for (const [id, hundredths] of this.changes) movers.push({ id, hundredths });
    return pickMoves(movers, this.leaders, this.now(), { holdMs: this.holdMs, instant });
  }

  private pick(instant: boolean) {
    const next = this.choose(instant);
    if (next === this.leaders) return;
    this.leaders = next;
    for (const listener of this.listeners) listener();
  }
}
