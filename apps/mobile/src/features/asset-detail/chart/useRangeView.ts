// The selected range and the range whose data is drawn, as plan 007, Decision 6, and
// docs/design/motion.md, sections 4.4 and 4.5, describe: the selection leads and the data follows.
// A cached range draws at once; an uncached one keeps the previous line for `delay.dimLoading`,
// then dims it; an error while connected or a wait for the connection replaces it.
import type { HistoryResponse, Range } from '@markets/contracts';
import { RANGES as RANGE_GRIDS } from '@markets/contracts';
import { useEffect, useRef, useState } from 'react';

import { useAssetHistory, usePrefetch } from '@/core/api';
import { delay } from '@/ui/motion';

/**
 * - `ready`: the selected range is drawn.
 * - `waiting`: the previous range stays, at full strength, for up to `delay.dimLoading`.
 * - `dimmed`: the previous line dims; the header shows the new period and "—".
 * - `offline`: the request waits for the connection; the chart shows its still skeleton.
 * - `error`: the request failed while connected, after its retries.
 * - `loading`: nothing has been drawn yet; the chart shows its skeleton.
 */
export type RangePhase = 'ready' | 'waiting' | 'dimmed' | 'offline' | 'error' | 'loading';

export type RangeView = {
  selected: Range;
  select: (range: Range) => void;
  /** The range drawn and its data, which can trail the selection. */
  shown: { range: Range; history: HistoryResponse } | undefined;
  phase: RangePhase;
  /** Whether the selected range's request is in flight, for the skeleton's shimmer. */
  fetching: boolean;
  /** Retries the selected range after an error. */
  retry: () => void;
};

const OTHER_RANGES = (Object.keys(RANGE_GRIDS) as Range[]).filter((range) => range !== '1D');

export function useRangeView(id: string): RangeView {
  // 1D on open; the selection lasts while the screen stays mounted.
  const [selected, setSelected] = useState<Range>('1D');
  const query = useAssetHistory(id, selected);
  const [shown, setShown] = useState<RangeView['shown']>(undefined);
  // The range whose wait passed `delay.dimLoading` without its data.
  const [slowRange, setSlowRange] = useState<Range | null>(null);

  // The drawn range follows the selection once its data is here. A late response for a range the
  // user has left fills the cache and is never drawn, since this query no longer reads it.
  const data = query.data;
  if (data && (shown?.range !== selected || shown.history !== data)) {
    setShown({ range: selected, history: data });
  }

  // An uncached range keeps the previous line for 300 ms before it dims.
  const missing = !data;
  useEffect(() => {
    if (!missing) return;
    const timer = setTimeout(() => setSlowRange(selected), delay.dimLoading);
    return () => clearTimeout(timer);
  }, [selected, missing]);
  // A range that arrived is no longer slow, so selecting it again later waits its 300 ms afresh.
  if (data && slowRange === selected) setSlowRange(null);
  const slow = missing && slowRange === selected;

  // Every other range prefetches once 1D has loaded, so switches feel instant.
  const prefetch = usePrefetch();
  const prefetched = useRef(false);
  const oneDayLoaded = selected === '1D' && data !== undefined;
  useEffect(() => {
    if (!oneDayLoaded || prefetched.current) return;
    prefetched.current = true;
    // Prefetching never throws; a failure leaves the range to load when it's selected.
    for (const range of OTHER_RANGES) void prefetch.history(id, range);
  }, [oneDayLoaded, prefetch, id]);

  // While Try again refetches a failed range, the error gives way at once to the waiting state.
  const retrying = query.isError && query.fetchStatus === 'fetching';
  const phase: RangePhase = data
    ? 'ready'
    : query.isError && !retrying
      ? 'error'
      : query.fetchStatus === 'paused'
        ? 'offline'
        : !shown
          ? 'loading'
          : slow
            ? 'dimmed'
            : 'waiting';

  return {
    selected,
    select: setSelected,
    shown,
    phase,
    fetching: query.fetchStatus === 'fetching',
    retry: () => void query.refetch(),
  };
}
