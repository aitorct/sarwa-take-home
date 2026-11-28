// Marks the stocks a swipe just toggled, so only the swiped row's watched star animates, as
// docs/design/motion.md, section 4.3, asks: every other place switches at once. A mark lasts a
// moment after the release, long enough for the commit to render, then clears, so a cell recycled
// to the same stock later, or a toggle from the menu or the header, never pops.
import { useSyncExternalStore } from 'react';

/** How long a mark lasts after the release. */
export const SWIPE_MARK_MS = 500;

const marks = new Set<string>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

/** Records a swipe's toggle of `id`, at its release. */
export function markSwiped(id: string): void {
  clearTimeout(timers.get(id));
  marks.add(id);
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

/** Whether a swipe toggled `id` a moment ago. */
export function useSwipeMark(id: string): boolean {
  return useSyncExternalStore(subscribe, () => marks.has(id));
}
