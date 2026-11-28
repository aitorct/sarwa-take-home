// How a row asks its screen to remove a stock without a swipe, from the long-press menu or a
// screen reader's action, as plan 008, Decisions 5 and 7, describe. The Watchlist provides it, so
// the row slides out and its slot closes; elsewhere there's none, and the row toggles the store.
import { createContext, use } from 'react';

export type RemovalVia = 'menu' | 'screenReader';

export type Removal = {
  /** Removes a watched stock: the store at once, the row once it has gone. */
  remove: (id: string, via: RemovalVia) => void;
};

export const RemovalContext = createContext<Removal | null>(null);

/** The screen's removal, or null where rows toggle the store directly. */
export function useRemoval(): Removal | null {
  return use(RemovalContext);
}
