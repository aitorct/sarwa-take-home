// One active swipe per list, as plan 006, Decision 6, decides: rows inside a group share one slot,
// held from a swipe's activation until its row is home again, so another row's swipe can't start
// while one is open or returning. A row outside any group holds its own slot.
import { createContext, use, type ReactNode } from 'react';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

/** The swiping row's token, or null when no row in the group is away from home. */
export type SwipeSlot = SharedValue<string | null>;

const SwipeGroupContext = createContext<SwipeSlot | null>(null);

export function SwipeGroup({ children }: { children: ReactNode }) {
  const slot = useSharedValue<string | null>(null);
  return <SwipeGroupContext value={slot}>{children}</SwipeGroupContext>;
}

/** The group's slot, or the row's own when it's in no group. */
export function useSwipeSlot(): SwipeSlot {
  const own = useSharedValue<string | null>(null);
  return use(SwipeGroupContext) ?? own;
}
