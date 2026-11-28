// The current minute, for decisions such as whether a time is today. It re-renders its reader once
// a minute at most, and reads the clock in the store's snapshot rather than during render.
import { useSyncExternalStore } from 'react';

const MINUTE = 60_000;

function subscribe(listener: () => void): () => void {
  const timer = setInterval(listener, MINUTE);
  return () => clearInterval(timer);
}

function snapshot(): number {
  return Math.floor(Date.now() / MINUTE) * MINUTE;
}

/** The start of the current minute, in milliseconds. */
export function useMinute(): number {
  return useSyncExternalStore(subscribe, snapshot);
}
