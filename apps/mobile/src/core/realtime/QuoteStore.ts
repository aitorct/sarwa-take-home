// The app's live prices, as the live data record, 0002, and plan 005, Decision 2, describe. One
// entry per asset, in three immutable slices with their own listeners, so a component re-renders
// only when a value it reads changes. Every source, a REST payload, a snapshot or a frame, goes
// through one `apply`, where the newer quote by the server's time wins. It also keeps the
// ref-counts of the assets the app holds, and tells the stream when one gains its first holder or
// loses its last.
import { RANGES, type Quote } from '@markets/contracts';

import { createLogger } from '@/core/logging/logger';
import { direction, type Direction } from '@/lib/decimal';

const log = createLogger('quotes');

/** Where a quote came from. Only live frames give a price a direction to roll in. */
export type QuoteSource = 'rest' | 'snapshot' | 'frame';

/** What rows, the detail header and the preview read. */
export type Headline = Readonly<{
  price: string;
  /** The server's time of the last price change, not of the last quote. */
  changedAt: number;
  /**
   * `up` or `down` when a live frame changed the price in this headline; `none` when a snapshot or
   * a REST payload changed it, or when only the 24-hour reference changed, so a new headline rolls
   * the header only for a live price change.
   */
  move: Direction;
  reference24h: string;
  reference24hTs: number;
}>;

/** What the detail screen's tiles read; it changes with most ticks, because the volume does. */
export type Stats = Readonly<{ high24h: string; low24h: string; volume24h: number }>;

export type TailPoint = Readonly<{ ts: number; price: string }>;

/** The live line after the fetched series, on the 1D grid. */
export type Tail = Readonly<{
  points: readonly TailPoint[];
  /**
   * The server time of the last price before the latest gap, which no points cover, or
   * `undefined` if none opened. It stays set: a fetched series that ends after it covers the gap,
   * so a sparkline or chart holds its line while its refetch is in flight and draws the tail after
   * the fetched series once it lands.
   */
  gapAt: number | undefined;
}>;

export type Slice = 'headline' | 'stats' | 'tail';

/** Assets that gained their first holder, and assets that lost their last. */
export type HoldChange = { added: readonly string[]; removed: readonly string[] };

/** The tail's step: the 1D chart's grid, so the tail extends it with the chart's own points. */
export const TAIL_STEP_MS = RANGES['1D'].step;
/** One day of steps, so a tail stays bounded even if the reference stopped moving. */
export const TAIL_MAX_POINTS = RANGES['1D'].window / TAIL_STEP_MS;

const EMPTY_TAIL: Tail = Object.freeze({ points: Object.freeze([]), gapAt: undefined });

type Entry = { latestTs: number; headline: Headline; stats: Stats; tail: Tail };

type Listeners = Record<Slice, Set<() => void>>;

function nextTail(tail: Tail, previous: Entry, quote: Quote): Tail {
  let { points, gapAt } = tail;
  const elapsed = quote.ts - previous.latestTs;
  if (elapsed > TAIL_STEP_MS) {
    // Nothing is known about the prices in between, so the gap gets no points; a refetch fills it.
    gapAt = previous.latestTs;
  } else {
    const crossed = Math.floor(quote.ts / TAIL_STEP_MS);
    if (crossed > Math.floor(previous.latestTs / TAIL_STEP_MS)) {
      // The stored price is the last one before the boundary, so it stands for the boundary.
      points = [
        ...points,
        Object.freeze({ ts: crossed * TAIL_STEP_MS, price: previous.headline.price }),
      ];
    }
  }
  if (quote.reference24hTs !== previous.headline.reference24hTs) {
    // The 24-hour window moved: the tail starts after the new reference.
    const start = points.findIndex((point) => point.ts > quote.reference24hTs);
    points = start === -1 ? [] : start === 0 ? points : points.slice(start);
  }
  if (points.length > TAIL_MAX_POINTS) points = points.slice(points.length - TAIL_MAX_POINTS);
  if (points === tail.points && gapAt === tail.gapAt) return tail;
  return Object.freeze({ points: Object.freeze(points), gapAt });
}

function headlineOf(quote: Quote, changedAt: number, move: Direction): Headline {
  return Object.freeze({
    price: quote.price,
    changedAt,
    move,
    reference24h: quote.reference24h,
    reference24hTs: quote.reference24hTs,
  });
}

function statsOf(quote: Quote): Stats {
  return Object.freeze({
    high24h: quote.high24h,
    low24h: quote.low24h,
    volume24h: quote.volume24h,
  });
}

export class QuoteStore {
  #entries = new Map<string, Entry>();
  #listeners = new Map<string, Listeners>();
  #holders = new Map<string, number>();
  #holdListeners = new Set<(change: HoldChange) => void>();

  /**
   * Applies quotes from any source in one pass: each is taken only when it's newer than the one
   * stored, then every listener of a slice that changed is called once.
   */
  apply(quotes: readonly Quote[], source: QuoteSource): void {
    const changed = new Set<() => void>();
    const notify = (id: string, slice: Slice) => {
      const listeners = this.#listeners.get(id)?.[slice];
      if (listeners) for (const listener of listeners) changed.add(listener);
    };

    for (const quote of quotes) {
      const previous = this.#entries.get(quote.id);
      if (!previous) {
        this.#entries.set(quote.id, {
          latestTs: quote.ts,
          headline: headlineOf(quote, quote.ts, 'none'),
          stats: statsOf(quote),
          tail: EMPTY_TAIL,
        });
        notify(quote.id, 'headline');
        notify(quote.id, 'stats');
        notify(quote.id, 'tail');
        continue;
      }
      // A late quote never moves a price, a high, a low or the volume back.
      if (quote.ts < previous.latestTs || quote.reference24hTs < previous.headline.reference24hTs)
        continue;
      if (
        quote.ts === previous.latestTs &&
        (quote.reference24hTs === previous.headline.reference24hTs ||
          quote.price !== previous.headline.price)
      )
        continue;

      const tail = nextTail(previous.tail, previous, quote);
      let { headline, stats } = previous;
      const priceChanged = quote.price !== headline.price;
      if (
        priceChanged ||
        quote.reference24h !== headline.reference24h ||
        quote.reference24hTs !== headline.reference24hTs
      ) {
        headline = priceChanged
          ? headlineOf(
              quote,
              quote.ts,
              source === 'frame' ? direction(headline.price, quote.price) : 'none',
            )
          : headlineOf(quote, headline.changedAt, 'none');
        notify(quote.id, 'headline');
      }
      if (
        quote.high24h !== stats.high24h ||
        quote.low24h !== stats.low24h ||
        quote.volume24h !== stats.volume24h
      ) {
        stats = statsOf(quote);
        notify(quote.id, 'stats');
      }
      if (tail !== previous.tail) notify(quote.id, 'tail');
      this.#entries.set(quote.id, { latestTs: quote.ts, headline, stats, tail });
    }

    for (const listener of changed) {
      try {
        listener();
      } catch (error) {
        log.error('A quote listener threw', error);
      }
    }
  }

  getHeadline(id: string): Headline | undefined {
    return this.#entries.get(id)?.headline;
  }

  getStats(id: string): Stats | undefined {
    return this.#entries.get(id)?.stats;
  }

  getTail(id: string): Tail {
    return this.#entries.get(id)?.tail ?? EMPTY_TAIL;
  }

  /** Calls `listener` when the slice of `id` changes. Returns the function that stops it. */
  subscribe(id: string, slice: Slice, listener: () => void): () => void {
    let listeners = this.#listeners.get(id);
    if (!listeners) {
      listeners = { headline: new Set(), stats: new Set(), tail: new Set() };
      this.#listeners.set(id, listeners);
    }
    const set = listeners[slice];
    set.add(listener);
    return () => {
      set.delete(listener);
    };
  }

  /**
   * Holds `ids` on the stream until the returned function releases them. An asset with no holders
   * keeps its quote and tail.
   */
  hold(ids: readonly string[]): () => void {
    const unique = [...new Set(ids)];
    const added = unique.filter((id) => {
      const count = this.#holders.get(id) ?? 0;
      this.#holders.set(id, count + 1);
      return count === 0;
    });
    if (added.length > 0) this.#emitHoldChange({ added, removed: [] });

    let released = false;
    return () => {
      if (released) return;
      released = true;
      const removed = unique.filter((id) => {
        const count = this.#holders.get(id) ?? 0;
        if (count <= 1) {
          this.#holders.delete(id);
          return count === 1;
        }
        this.#holders.set(id, count - 1);
        return false;
      });
      if (removed.length > 0) this.#emitHoldChange({ added: [], removed });
    };
  }

  /** Every asset with at least one holder. */
  heldIds(): string[] {
    return [...this.#holders.keys()];
  }

  /** Calls `listener` whenever an asset gains its first holder or loses its last. */
  onHoldChange(listener: (change: HoldChange) => void): () => void {
    this.#holdListeners.add(listener);
    return () => {
      this.#holdListeners.delete(listener);
    };
  }

  #emitHoldChange(change: HoldChange) {
    for (const listener of this.#holdListeners) listener(change);
  }
}
