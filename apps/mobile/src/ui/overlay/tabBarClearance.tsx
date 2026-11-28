// How far the tab bar reaches up from the bottom of the window. Native tabs don't expose the bar's
// height. On iOS the glass bar floats over the content and keeps its height at every text size, so
// a fixed value holds. Android's navigation bar grows with the font scale, so there the overlay
// measures where the tabs' content area ends instead.
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useSyncExternalStore, type ComponentRef, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';

// The tab bar's height per platform above the bottom inset, as Expo's SDK 58 template sets it.
// Android uses it only until the first measurement.
const TAB_BAR_HEIGHT = Platform.select({ ios: 50, default: 80 });

// Bottom edges in window coordinates: the overlay's layer, which fills the window, and the tabs'
// content area, which ends where the tab bar starts.
const edges: { window?: number; content?: number } = {};
let snapshot: number | undefined;
const listeners = new Set<() => void>();

function update(key: keyof typeof edges, bottom: number) {
  if (edges[key] === bottom) return;
  edges[key] = bottom;
  snapshot =
    edges.window !== undefined && edges.content !== undefined
      ? edges.window - edges.content
      : undefined;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The distance from the bottom of the window to the top of the tab bar, for views outside the
 * tabs' screens, such as the capsule in the root overlay. A screen inside the tabs uses
 * `useScreenBottomInset`: on iOS its safe area already includes the tab bar, so adding the bar's
 * height again would count it twice.
 */
export function useTabBarClearance(): number {
  const fallback = useSafeAreaInsets().bottom + TAB_BAR_HEIGHT;
  const measured = useSyncExternalStore(subscribe, () => snapshot);
  return Platform.OS === 'android' && measured !== undefined ? measured : fallback;
}

/** Reports a view's bottom edge in window coordinates each time it lays out, while `reports`. */
function useBottomEdge(key: keyof typeof edges, reports = true) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const measure = () => {
    if (!reports) return;
    ref.current?.measureInWindow((_x, y, _width, height) => {
      if (height > 0) update(key, y + height);
    });
  };
  return { ref, onLayout: measure, measure };
}

/**
 * Wraps a tab's stack so the overlay knows where the tab bar starts. Measures on Android only, and
 * only while its tab is focused: a hidden tab can lay out at the window's full height, as the
 * Watchlist tab does at Android's largest font scales, and would hide the bar's height.
 */
export function TabContent({ children }: { children: ReactNode }) {
  const focused = useIsFocused();
  const { ref, onLayout, measure } = useBottomEdge('content', focused);
  // A tab that gains focus reports its own edge, which may differ from the last tab's.
  useEffect(() => {
    if (focused) measure();
  }, [focused, measure]);
  if (Platform.OS !== 'android') return children;
  return (
    <View ref={ref} onLayout={onLayout} collapsable={false} style={styles.fill}>
      {children}
    </View>
  );
}

/** The overlay's measured layer, which fills the window. */
export function useWindowEdge() {
  return useBottomEdge('window');
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
