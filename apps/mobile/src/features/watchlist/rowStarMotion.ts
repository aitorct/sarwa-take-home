import { createContext, use, useSyncExternalStore } from 'react';

import { delay } from '@/ui/motion';

import { toggleWatched } from './store';

/** The row that owns the gesture or menu action. */
export const RowStarScope = createContext<object | null>(null);

/** How long a mark lasts after the release. */
const MARK_LIFETIME_MS = 500;

/** The originating row and how long its star waits for the gesture to settle. */
const marks = new Map<string, { scope: object | null; delayMs: number }>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

/** Marks the originating row before the watchlist store publishes the new value. */
export function markRowStar(
  id: string,
  scope: object | null,
  delayMs: number = delay.starPop,
): void {
  clearTimeout(timers.get(id));
  marks.set(id, { scope, delayMs });
  timers.set(
    id,
    setTimeout(() => {
      marks.delete(id);
      timers.delete(id);
      notify();
    }, MARK_LIFETIME_MS),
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
export function resetRowStarMarks(): void {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  marks.clear();
  notify();
}

/** The delay before this row animates its star, or undefined when it should switch immediately. */
export function useRowStarDelay(id: string): number | undefined {
  const scope = use(RowStarScope);
  return useSyncExternalStore(subscribe, () => {
    const mark = marks.get(id);
    return mark && mark.scope === scope ? mark.delayMs : undefined;
  });
}

/** Commit immediately. The originating star waits for the native menu to finish closing. */
export function useRowMenuToggle(id: string, menuCloseMs: number): () => void {
  const scope = use(RowStarScope);
  return () => {
    if (scope) markRowStar(id, scope, menuCloseMs);
    toggleWatched(id);
  };
}
