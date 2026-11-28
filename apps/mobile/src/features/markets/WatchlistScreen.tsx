// The Watchlist: the starred stocks, newest first, in the same live rows as Stocks, as
// docs/design/ux-foundations.md, section 4, describes. Removing a stock here slides its row out and
// closes the gap, as plan 008, Decisions 2 and 3, describe: the store drops the stock at once, so
// every other screen updates, while this screen keeps the row until it has gone.
import { useIsFocused } from 'expo-router';
import { useState } from 'react';

import { useAssetList, type ListedAsset } from '@/core/api';
import { useWatchedIds } from '@/features/watchlist';
import { useMotionPreference } from '@/ui/motion';

import { sameIds, withLeaving, type LeavingPhase } from './watchlist/leaving';
import { WatchlistList } from './watchlist/WatchlistList';

type Leaving = ReadonlyMap<string, LeavingPhase>;

/** The ids to show, kept across renders so a leaving row stays where it was. */
function useShownIds(ids: readonly string[], leaving: Leaving) {
  const [shown, setShown] = useState<readonly string[]>(ids);
  const next = withLeaving(shown, ids, new Set(leaving.keys()));
  if (!sameIds(next, shown)) setShown(next);
  return next;
}

function withPhase(current: Leaving, id: string, phase: LeavingPhase | undefined): Leaving {
  if (current.get(id) === phase) return current;
  const next = new Map(current);
  if (phase) next.set(id, phase);
  else next.delete(id);
  return next;
}

export function WatchlistScreen() {
  const list = useAssetList();
  const ids = useWatchedIds();
  const isFocused = useIsFocused();
  const reduced = useMotionPreference();
  const [leaving, setLeaving] = useState<Leaving>(() => new Map());

  const shownIds = useShownIds(ids, leaving);
  const byId = new Map((list.data ?? []).map((asset) => [asset.id, asset]));
  const assets: ListedAsset[] = shownIds.flatMap((id) => byId.get(id) ?? []);

  // Only the focused screen animates a removal; under reduced motion the row goes at once. The
  // swipe calls this in the callback that removes the stock from the store, so every commit holds
  // the row until its slot has closed.
  const onLeave = (id: string) => {
    if (isFocused && !reduced) setLeaving((current) => withPhase(current, id, 'sliding'));
  };
  const onClosed = (id: string) => setLeaving((current) => withPhase(current, id, undefined));

  return (
    <WatchlistList
      assets={assets}
      market={list.data ?? []}
      leaving={leaving}
      onLeave={onLeave}
      onClosed={onClosed}
    />
  );
}
