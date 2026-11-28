// Room below a list's content so it can scroll the whole of Android's app bar collapse. A list that
// scrolls less than that would leave the bar resting part-way, so it gets the difference as bottom
// padding; a list that doesn't scroll at all keeps the bar expanded and gets none.
//
// While the screen is in view the room only grows: a removal that shortens the list keeps it, so
// the offset, the rows above and the bar stay put, as the Watchlist's spacer keeps them
// (ux-foundations §4). It's measured again when the screen blurs or refreshes.
import { useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

import type { ListAppBar } from '@/ui/navigation';

export function useCollapseRoom(
  appBar: ListAppBar | undefined,
  { focused, refreshing }: { focused: boolean; refreshing: boolean },
) {
  // The content's own height, without the room it was given when measured.
  const [sizes, setSizes] = useState({ viewport: 0, content: 0 });
  const [held, setHeld] = useState(0);

  const range = appBar ? appBar.heights.expanded - appBar.heights.collapsed : 0;
  const scrolls = sizes.content - sizes.viewport;
  const needed = appBar && scrolls > 0 && scrolls < range ? range - scrolls : 0;
  const room = focused && !refreshing ? Math.max(needed, held) : needed;
  if (room !== held) setHeld(room);

  return {
    room,
    onLayout: (event: LayoutChangeEvent) => {
      const viewport = event.nativeEvent.layout.height;
      setSizes((current) => (current.viewport === viewport ? current : { ...current, viewport }));
    },
    onContentSizeChange: (_width: number, height: number) => {
      const content = height - room;
      setSizes((current) => (current.content === content ? current : { ...current, content }));
    },
  };
}
