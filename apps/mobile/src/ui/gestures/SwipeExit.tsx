// What follows a `remove` swipe's exit, as plan 008, Decision 3, describes: the Watchlist's slot
// closes `duration.fast` after the slide starts, once the action's content has faded. Both start
// from the same call on the UI thread, so nothing waits on JavaScript between the two motions.
import { createContext, use, type ReactNode } from 'react';

export type SwipeExit = {
  /** A worklet called on the UI thread in the frame the row starts sliding out. */
  start: () => void;
};

const SwipeExitContext = createContext<SwipeExit | null>(null);

export function SwipeExitProvider({ value, children }: { value: SwipeExit; children: ReactNode }) {
  return <SwipeExitContext value={value}>{children}</SwipeExitContext>;
}

/** What follows this row's exit, if anything. */
export function useSwipeExit(): SwipeExit | null {
  return use(SwipeExitContext);
}
