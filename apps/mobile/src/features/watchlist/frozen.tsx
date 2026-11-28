// A row leaving the Watchlist keeps its look until it has gone, as plan 008, Decision 2, describes:
// the store drops the stock at its removal, so every other screen updates at once, while the
// leaving row still shows its star, its spoken state and its menu label as they were.
import { createContext, use, type ReactNode } from 'react';

import { useIsWatched } from './store';

const FrozenContext = createContext(false);

/** Marks a subtree as a leaving row, shown as watched until it unmounts. */
export function FrozenWatched({ frozen, children }: { frozen: boolean; children: ReactNode }) {
  return <FrozenContext value={frozen}>{children}</FrozenContext>;
}

/** Whether this row is leaving: it takes no actions and keeps showing as watched. */
export function useIsLeavingRow(): boolean {
  return use(FrozenContext);
}

/** Whether to show a stock as watched: its state in the store, or held while its row leaves. */
export function useShowsWatched(id: string): boolean {
  const watched = useIsWatched(id);
  return use(FrozenContext) || watched;
}
