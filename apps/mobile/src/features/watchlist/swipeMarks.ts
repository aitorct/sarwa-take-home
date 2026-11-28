// Marks the stocks a swipe just toggled, so only the swiped row's watched star animates, as
// docs/design/motion.md, section 4.3, asks: every other place switches at once. A mark lasts a
// moment after the release, long enough for the commit to render, then clears, so a cell recycled
// to the same stock later, or a toggle from the menu or the header, never pops.
//
// A swipe's mark carries its row's scope, so the same stock's star elsewhere, such as its row in
// the hidden Watchlist, switches at once too (plan 008's finding, fixed in plan 009). A mark with no
// scope pops every star for the stock.
import { createContext, use, useSyncExternalStore } from 'react';

/** The swiped row's scope, which its watched star reads. */
export const SwipeMarkScope = createContext<object | null>(null);

/** How long a mark lasts after the release. */
export const SWIPE_MARK_MS = 500;

/** Each marked stock, with the scope of the row that marked it, or null for any row. */
const marks = new Map<string, object | null>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

/** Records a swipe's toggle of `id`, at its release, for the row with `scope`. */
export function markSwiped(id: string, scope: object | null = null): void {
  clearTimeout(timers.get(id));
  marks.set(id, scope);
  timers.set(
    id,
    setTimeout(() => {
      marks.delete(id);
      timers.delete(id);
      notify();
    }, SWIPE_MARK_MS),
  );
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Clears every mark and its timer, so each test starts with none. */
export function resetSwipeMarks(): void {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  marks.clear();
  notify();
}

/** Whether a swipe in this row toggled `id` a moment ago. */
export function useSwipeMark(id: string): boolean {
  const scope = use(SwipeMarkScope);
  return useSyncExternalStore(subscribe, () => {
    if (!marks.has(id)) return false;
    const owner = marks.get(id);
    return owner === null || owner === scope;
  });
}
