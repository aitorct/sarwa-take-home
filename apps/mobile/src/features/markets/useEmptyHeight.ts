// The height a list's empty or error view gets, so it centers between the title and the tab bar.
// On iOS the list runs under the large title and the tab bar, so it's the list's height less both.
// On Android the list runs under the app bar and ends at the tab bar, so it's the list's height
// less the bar's expanded height; with no app bar, the view fills the list.
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useEffect, useState } from 'react';
import { Platform, useWindowDimensions, type LayoutChangeEvent } from 'react-native';

import type { AppBarHeights } from '@/ui/native';
import { useScreenBottomInset } from '@/ui/overlay';

// On a screen's first render the native stack reports a default header height, for a bar without
// a large title, and the real one arrives from the native side a few frames later. Both tabs show
// the same large title, so the height another screen measured stands in until the new screen's own
// arrives; otherwise the view centered lower for those frames, then moved up. The default is the
// shorter bar, so a larger height is the large title's: a list that mounted after its header
// settled never sees its height change, and is remembered for being larger.
let measuredHeader: number | undefined;

export function useEmptyHeight(appBar?: AppBarHeights) {
  const reported = useHeaderHeight();
  const [firstReported] = useState(reported);
  const headerArrived = reported !== firstReported;
  useEffect(() => {
    if (headerArrived || measuredHeader === undefined || reported > measuredHeader) {
      measuredHeader = reported;
    }
  }, [headerArrived, reported]);
  const headerHeight =
    !headerArrived && measuredHeader !== undefined && measuredHeader > reported
      ? measuredHeader
      : reported;

  const tabBar = useScreenBottomInset();
  const window = useWindowDimensions();
  const [measured, setMeasured] = useState<number>();
  const onLayout = (event: LayoutChangeEvent) => setMeasured(event.nativeEvent.layout.height);
  // On iOS the list fills the window, so its height is known on the first frame, and the layout
  // only confirms it. Waiting for the layout centered the view in the whole list for a frame or
  // two, then moved it up.
  const listHeight = measured ?? (Platform.OS === 'ios' ? window.height : undefined);
  let height: number | undefined;
  if (listHeight !== undefined) {
    if (Platform.OS === 'ios') height = listHeight - headerHeight - tabBar;
    else if (appBar) height = listHeight - appBar.expanded;
  }
  return { height, onLayout };
}
