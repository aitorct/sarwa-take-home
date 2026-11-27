// The watchlist: the stocks the user starred, newest first, as plan 006, Decision 7, and record
// 0003 decide. A Zustand store saved to MMKV through `persist`, so stars show on the first frame
// and survive a relaunch. Starring is local and instant: it never waits for the network.
import { AssetId } from '@markets/contracts';
import { useStore } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';

import { mmkvStateStorage } from '@/core/storage';

export type WatchlistState = {
  /** Watched asset ids, the most recently starred first. */
  ids: string[];
  /** Watches a stock that isn't watched, and unwatches one that is. */
  toggle: (id: string) => void;
  add: (id: string) => void;
  remove: (id: string) => void;
};

/** The saved shape: only the ids, never the actions. */
type Saved = Pick<WatchlistState, 'ids'>;

export const WATCHLIST_KEY = 'watchlist';
export const WATCHLIST_VERSION = 1;

/**
 * The valid ids in whatever was saved, once each and in their order. Anything unreadable gives an
 * empty watchlist, so a corrupted or older value never breaks the app.
 */
export function readSavedIds(saved: unknown): string[] {
  const ids = (saved as Partial<Saved> | null | undefined)?.ids;
  if (!Array.isArray(ids)) return [];
  const valid = ids.filter((id): id is string => AssetId.safeParse(id).success);
  return [...new Set(valid)];
}

/** A watchlist store saved to `storage`. The app has one; tests build their own. */
export function createWatchlistStore(storage: StateStorage) {
  return createStore<WatchlistState>()(
    persist(
      (set, get) => ({
        ids: [],
        add: (id) => {
          if (get().ids.includes(id)) return;
          set({ ids: [id, ...get().ids] });
        },
        remove: (id) => set({ ids: get().ids.filter((watched) => watched !== id) }),
        toggle: (id) => (get().ids.includes(id) ? get().remove(id) : get().add(id)),
      }),
      {
        name: WATCHLIST_KEY,
        version: WATCHLIST_VERSION,
        storage: createJSONStorage(() => storage),
        partialize: ({ ids }): Saved => ({ ids }),
        // Version 0 saved the same shape, so it needs no step. Later versions add theirs here.
        migrate: (saved) => saved as Saved,
        // Runs on every load, whatever the version, so validation lives here rather than in
        // migrate, which runs only when the saved version differs.
        merge: (saved, current) => ({ ...current, ids: readSavedIds(saved) }),
      },
    ),
  );
}

export const watchlistStore = createWatchlistStore(mmkvStateStorage);

/** Whether a stock is watched. Re-renders only when that stock's state changes. */
export function useIsWatched(id: string): boolean {
  return useStore(watchlistStore, (state) => state.ids.includes(id));
}

/** Every watched id, the most recently starred first. */
export function useWatchedIds(): readonly string[] {
  return useStore(watchlistStore, (state) => state.ids);
}

/** Toggles a stock's watched state, from a swipe, a menu or a screen reader's action. */
export function toggleWatched(id: string): void {
  watchlistStore.getState().toggle(id);
}
