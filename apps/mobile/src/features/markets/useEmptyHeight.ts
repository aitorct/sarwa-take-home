// The height a list's empty or error view gets, so it centers between the title and the tab bar.
// On iOS the list runs under the large title and the tab bar, so it's the list's height less both.
// On Android the list runs under the app bar and ends at the tab bar, so it's the list's height
// less the bar's expanded height; with no app bar, the view fills the list.
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Platform, useWindowDimensions, type LayoutChangeEvent } from 'react-native';

import type { AppBarHeights } from '@/ui/native';
import { useScreenBottomInset } from '@/ui/overlay';

export function useEmptyHeight(appBar?: AppBarHeights) {
  const headerHeight = useHeaderHeight();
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
