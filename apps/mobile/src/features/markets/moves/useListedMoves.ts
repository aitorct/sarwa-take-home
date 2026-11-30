import { useEffect, useRef } from 'react';

import { useRefreshAssetList, type ListedAsset } from '@/core/api';
import { useBiggestMoves } from '@/core/realtime';

/** A visible or retained slot can name a new listing before the local asset list has it. */
export function useListedMoves(
  assets: readonly ListedAsset[] | undefined,
  rise: boolean,
  fall: boolean,
) {
  const eligible = (assets?.length ?? 0) >= 2;
  const ranking = useBiggestMoves(eligible && (rise || fall));
  const refresh = useRefreshAssetList();
  const requested = useRef(new Set<string>());
  useEffect(() => {
    if (!eligible || !assets || !ranking || (!rise && !fall)) return;
    for (const asset of assets) requested.current.delete(asset.id);
    const leaders = [rise && ranking.rise, fall && ranking.fall];
    let missing = false;
    for (const leader of leaders) {
      if (
        !leader ||
        requested.current.has(leader.id) ||
        assets.some((asset) => asset.id === leader.id)
      )
        continue;
      requested.current.add(leader.id);
      missing = true;
    }
    if (missing) void refresh().catch(() => {});
  }, [eligible, assets, ranking, rise, fall, refresh]);
  return eligible ? ranking : undefined;
}
