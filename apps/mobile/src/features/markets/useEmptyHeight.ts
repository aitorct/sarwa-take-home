// The height a list's empty or error view gets, so it centers between the title and the tab bar.
// On iOS the list runs under the large title and the tab bar, so it's the list's height less both;
// on Android the list already sits between the app bar and the tab bar, and fills its height.
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Platform, type LayoutChangeEvent } from 'react-native';

import { useTabBarClearance } from '@/ui/overlay';

export function useEmptyHeight() {
  const headerHeight = useHeaderHeight();
  const tabBar = useTabBarClearance();
  const [listHeight, setListHeight] = useState<number>();
  const onLayout = (event: LayoutChangeEvent) => setListHeight(event.nativeEvent.layout.height);
  const height =
    Platform.OS === 'ios' && listHeight !== undefined
      ? listHeight - headerHeight - tabBar
      : undefined;
  return { height, onLayout };
}
