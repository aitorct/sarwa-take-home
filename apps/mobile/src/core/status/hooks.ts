// React's view of the connection's health and the status capsule. Plan 006's capsule renders from
// `useCapsule`, its marks from `useStale`, its announcements from `useAnnouncement`, and writes its
// height with `useSetCapsuleInset`, which lists read with `useCapsuleInset` to pad themselves.
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';

import { useMarket } from '@/core/market/context';

import { showsProblem, type Announcement, type CapsuleLogEntry, type CapsuleView } from './capsule';
import type { Health } from './health';

/** Whether the stream is live, and which problem shows once the grace period has passed. */
export function useHealth(): Health {
  const { health } = useMarket();
  return useSyncExternalStore(
    (listener) => health.subscribe(listener),
    () => health.get(),
  );
}

/** What the capsule shows: its message, the stale flag and the latest announcement. */
export function useCapsule(): CapsuleView {
  const { capsule } = useMarket();
  return useSyncExternalStore(
    (listener) => capsule.subscribe(listener),
    () => capsule.getView(),
  );
}

/** Whether the capsule shows a connection problem; skeletons hold still while it does. */
export function useCapsuleProblem(): boolean {
  const { capsule } = useMarket();
  return useSyncExternalStore(
    (listener) => capsule.subscribe(listener),
    () => showsProblem(capsule.getView().message),
  );
}

/** Reads, when called, whether the capsule shows a problem, for a decision made at a press. */
export function useCapsuleProblemReader(): () => boolean {
  const { capsule } = useMarket();
  return useCallback(() => showsProblem(capsule.getView().message), [capsule]);
}

/** Whether prices are marked stale: while the capsule's connection state is a problem. */
export function useStale(id?: string): boolean {
  const { capsule, stream } = useMarket();
  const pending = useSyncExternalStore(
    stream.subscribeFreshness,
    () => !!id && stream.isQuotePending(id),
  );
  const stale = useSyncExternalStore(
    (listener) => capsule.subscribe(listener),
    () => capsule.getView().stale,
  );
  return pending || stale;
}

/** The capsule's latest messages and announcements, for the gallery. */
export function useCapsuleLog(): readonly CapsuleLogEntry[] {
  const { capsule } = useMarket();
  return useSyncExternalStore(
    (listener) => capsule.subscribe(listener),
    () => capsule.getLog(),
  );
}

/** The capsule's height, which lists add to their bottom padding. */
export function useCapsuleInset(): number {
  const { inset } = useMarket();
  return useSyncExternalStore(
    (listener) => inset.subscribe(listener),
    () => inset.get(),
  );
}

/** Writes the capsule's height: as it starts entering, and 0 once it has left. */
export function useSetCapsuleInset(): (height: number) => void {
  const { inset } = useMarket();
  return useCallback((height: number) => inset.set(height), [inset]);
}

/** Whether the device reports a network: `false` only when it reports none, for diagnostics. */
export function useNetworkConnected(): boolean | undefined {
  const { network } = useMarket();
  return useSyncExternalStore(
    (listener) => network.subscribe(listener),
    () => network.isConnected(),
  );
}

/** Shows "Couldn't refresh", as a failed pull to refresh does. */
export function usePostNotice(): () => void {
  const { capsule } = useMarket();
  return useCallback(() => capsule.postNotice(), [capsule]);
}

/** Hides the capsule while `active`; screens pass whether their full-screen state is focused. */
export function useFullScreenState(active: boolean): void {
  const { capsule } = useMarket();
  useEffect(() => (active ? capsule.holdFullScreen() : undefined), [capsule, active]);
}

/** Calls `onAnnounce` once for each new announcement, with its key in the `common` namespace. */
export function useAnnouncement(onAnnounce: (key: Announcement) => void): void {
  const { capsule } = useMarket();
  const handler = useRef(onAnnounce);
  useEffect(() => {
    handler.current = onAnnounce;
  });
  useEffect(() => {
    let last = capsule.getView().announcement?.id;
    return capsule.subscribe(() => {
      const announcement = capsule.getView().announcement;
      if (!announcement || announcement.id === last) return;
      last = announcement.id;
      handler.current(announcement.key);
    });
  }, [capsule]);
}
