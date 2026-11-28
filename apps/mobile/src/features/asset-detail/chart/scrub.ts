// The scrub's state, shared by the chart's gesture, which writes the matched point on the UI
// thread, and the header and time chip, which read it (plan 007, Decision 7). The scrub itself
// lives outside React, so only what reads it re-renders when the matched point changes, never once
// per frame. Victory's own press state isn't used: it resets whenever the chart's data changes,
// which a refetch or a new 5-minute point does.
import { useState, useSyncExternalStore } from 'react';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

import type { PreparedPoint } from './prepare';

export type Scrub = Readonly<{
  /** The matched point's index. */
  index: number;
  /** The prepared values as they were when the scrub began, so ticks can't change them. */
  points: readonly PreparedPoint[];
  /** Whether a screen reader's adjustment moved it, rather than a finger. */
  fromAdjustment: boolean;
}>;

/** The points' canvas positions, written on every draw, which the gesture matches against. */
export type Positions = { xs: number[]; ys: number[] };

export type ScrubStore = {
  get(): Scrub | null;
  set(scrub: Scrub | null): void;
  subscribe(listener: () => void): () => void;
  /** The matched index while a scrub runs, or -1. */
  index: SharedValue<number>;
  /** The cursor's position on the canvas. */
  x: SharedValue<number>;
  y: SharedValue<number>;
  /** 1 while the cursor shows, fading to 0 on release. */
  visible: SharedValue<number>;
  positions: SharedValue<Positions>;
};

type ScrubValues = Pick<ScrubStore, 'index' | 'x' | 'y' | 'visible' | 'positions'>;

/** A scrub store over the given shared values. */
export function createScrubStore(values: ScrubValues): ScrubStore {
  let scrub: Scrub | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => scrub,
    set(next) {
      if (next === scrub || (next && scrub && next.index === scrub.index)) return;
      scrub = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    ...values,
  };
}

/** One scrub store for a screen's lifetime. */
export function useScrubStore(): ScrubStore {
  const index = useSharedValue(-1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const visible = useSharedValue(0);
  const positions = useSharedValue<Positions>({ xs: [], ys: [] });
  const [store] = useState(() => createScrubStore({ index, x, y, visible, positions }));
  return store;
}

/** The current scrub, or null; re-renders only when the matched point changes. */
export function useScrub(store: ScrubStore): Scrub | null {
  return useSyncExternalStore(store.subscribe, store.get);
}

/** The index of the point whose x is nearest to `x`, by binary search over sorted positions. */
export function nearestIndex(xs: readonly number[], x: number): number {
  'worklet';
  if (xs.length === 0) return -1;
  let low = 0;
  let high = xs.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (xs[middle]! <= x) low = middle;
    else high = middle;
  }
  return Math.abs(xs[low]! - x) <= Math.abs(xs[high]! - x) ? low : high;
}
