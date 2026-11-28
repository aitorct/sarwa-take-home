// How far a tab's screen runs under the tab bar at its bottom. On iOS the glass tab bar floats over
// the screen, and react-native-screens gives the screen a safe-area bottom inset that already
// includes it, 83 points on the iPhone 18 Pro. On Android screens end above the navigation bar.
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** The height at a tab screen's bottom that the tab bar covers. */
export function useScreenBottomInset(): number {
  const { bottom } = useSafeAreaInsets();
  return Platform.OS === 'ios' ? bottom : 0;
}
