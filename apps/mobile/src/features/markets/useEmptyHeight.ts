// The height a list's empty or error view gets, so it centers between the title and the tab bar.
// On iOS the list runs under the large title and the tab bar, so it's the list's height less both.
// On Android the list runs under the app bar and ends at the tab bar, so it's the list's height
// less the bar's expanded height; with no app bar, the view fills the list.
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Platform, type LayoutChangeEvent } from 'react-native';

import type { AppBarHeights } from '@/ui/native';
import { useScreenBottomInset } from '@/ui/overlay';

export function useEmptyHeight(appBar?: AppBarHeights) {
  const headerHeight = useHeaderHeight();
  const tabBar = useScreenBottomInset();
  const [listHeight, setListHeight] = useState<number>();
  const onLayout = (event: LayoutChangeEvent) => setListHeight(event.nativeEvent.layout.height);
  let height: number | undefined;
  if (listHeight !== undefined) {
    if (Platform.OS === 'ios') height = listHeight - headerHeight - tabBar;
    else if (appBar) height = listHeight - appBar.expanded;
  }
  return { height, onLayout };
}
