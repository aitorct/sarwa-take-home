// The Watchlist's leaving rows, as plan 008, Decision 2, describes: each removed stock's row stays
// on screen, at its place, until its slot has closed. The set clears when the screen blurs, since
// a screen out of view has nothing to animate, and an entry that never reports gone clears after
// `timeoutMs`, so no row stays on screen for good.
import { useEffect, useRef, useState } from 'react';

import type { LeavingPhase } from './leaving';

export type Leaving = ReadonlyMap<string, LeavingPhase>;

function withPhase(current: Leaving, id: string, phase: LeavingPhase | undefined): Leaving {
  if (current.get(id) === phase) return current;
  const next = new Map(current);
  if (phase) next.set(id, phase);
  else next.delete(id);
  return next;
}

export function useLeaving({ focused, timeoutMs }: { focused: boolean; timeoutMs: number }) {
  const [leaving, setLeaving] = useState<Leaving>(() => new Map());
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const later = (ms: number, run: () => void) => {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      run();
    }, ms);
    timers.current.add(timer);
  };
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
  };
  useEffect(() => clearTimers, []);
  // A blurred screen drops its leaving rows in the render that sees the blur, and their timers.
  if (!focused && leaving.size > 0) setLeaving(new Map());
  useEffect(() => {
    if (!focused) clearTimers();
  }, [focused]);

  const set = (id: string, phase: LeavingPhase | undefined) =>
    setLeaving((current) => withPhase(current, id, phase));

  return {
    leaving,
    /** Starts a row's leave in `phase`; it clears on its own after the timeout. */
    begin: (id: string, phase: LeavingPhase) => {
      set(id, phase);
      later(timeoutMs, () => set(id, undefined));
    },
    /** Moves a row waiting for its menu to close on to sliding out, after `ms`. */
    exitAfter: (id: string, ms: number) =>
      later(ms, () =>
        setLeaving((current) =>
          current.get(id) === 'waiting' ? withPhase(current, id, 'exiting') : current,
        ),
      ),
    /** The row has gone. */
    end: (id: string) => set(id, undefined),
  };
}
