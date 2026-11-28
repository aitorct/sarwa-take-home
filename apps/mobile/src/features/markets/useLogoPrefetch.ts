// Prefetches the list's logos once it arrives, and again whenever it changes, as plan 009, Decision
// 4, describes, so rows scrolled into view later load their logos from the cache.
import { useEffect } from 'react';

import type { ListedAsset } from '@/core/api';
import { prefetchLogos } from '@/ui/logo';

export function useLogoPrefetch(assets: readonly ListedAsset[] | undefined) {
  useEffect(() => {
    if (assets) prefetchLogos(assets.map((asset) => asset.logoUrl));
  }, [assets]);
}
