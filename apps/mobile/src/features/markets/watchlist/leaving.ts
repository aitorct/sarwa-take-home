// The Watchlist's rows while some are leaving, as plan 008, Decision 2, describes: the store drops a
// removed id at once, so every other screen updates, while the Watchlist keeps its row in place
// until the row has gone.

/** Where a leaving row is: sliding after a swipe, waiting for a menu to close, or sliding out. */
export type LeavingPhase = 'sliding' | 'waiting' | 'exiting';

/**
 * The ids to show: the store's ids in their order, with each leaving id kept right after the row
 * it followed last time, so a row never jumps while the rows around it come and go. A leaving id
 * the store has again shows as a normal row, in the store's order.
 */
export function withLeaving(
  previous: readonly string[],
  ids: readonly string[],
  leaving: ReadonlySet<string>,
): string[] {
  const watched = new Set(ids);
  const next = [...ids];
  let anchor: string | undefined;
  for (const id of previous) {
    if (leaving.has(id) && !watched.has(id)) {
      // After the row it followed, or first when it led.
      const at = anchor === undefined ? 0 : next.indexOf(anchor) + 1;
      next.splice(at, 0, id);
    }
    if (watched.has(id) || leaving.has(id)) anchor = id;
  }
  return next;
}

/** Whether two id lists hold the same ids in the same order. */
export function sameIds(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

/**
 * Whether a leaving row has started going on screen, so the rows that stay no longer count it:
 * sliding, or exiting with motion. A row waiting for its menu to close is still at rest, and under
 * reduced motion an exiting row goes in one frame once it reports gone, so both still count.
 */
export function isGoing(phase: LeavingPhase | undefined, reduced: boolean): boolean {
  return phase === 'sliding' || (phase === 'exiting' && !reduced);
}
