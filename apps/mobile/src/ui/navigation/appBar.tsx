// Android's large flexible app bar on the root screens, Stocks and the Watchlist (plan 009,
// Decision 7). The bar draws in the stack's header, so a render error that replaces the screen
// keeps it, as it kept the native header. The screen's list and the bar meet here, by route: the
// list registers its native scroll view, which the bar follows on the UI thread, and reads back the
// bar's heights for its top inset.
import { useRoute } from 'expo-router/react-navigation';
import {
  createContext,
  use,
  useCallback,
  useLayoutEffect,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { findNodeHandle, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LargeAppBar, type AppBarHeights } from '../native';

type Link = {
  /** Whether the route's header draws the bar: only Android's root screens. */
  bar?: boolean;
  scrollViewTag?: number;
  heights?: AppBarHeights;
};

/** Material's 120 dp large flexible bar, collapsing to 64 dp, at the default font scale. */
const EXPANDED = 120;
const COLLAPSED = 64;

/** The heights before the bar has measured: exact at the default font scale. */
function defaultHeights(statusBarInset: number): AppBarHeights {
  return { expanded: statusBarInset + EXPANDED, collapsed: statusBarInset + COLLAPSED };
}

const links = new Map<string, Link>();
const listeners = new Set<() => void>();

function sameHeights(a: AppBarHeights | undefined, b: AppBarHeights | undefined) {
  return a?.expanded === b?.expanded && a?.collapsed === b?.collapsed;
}

function patch(key: string, next: Link) {
  const link = links.get(key) ?? {};
  const merged = { ...link, ...next };
  if (
    merged.bar === link.bar &&
    merged.scrollViewTag === link.scrollViewTag &&
    sameHeights(merged.heights, link.heights)
  ) {
    return;
  }
  links.set(key, merged);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function useLink(key: string): Link | undefined {
  return useSyncExternalStore(subscribe, () => links.get(key));
}

const RootAppBarContext = createContext(false);

/**
 * Wraps a root screen whose header draws the bar, Stocks or the Watchlist, so on Android its list
 * starts below the bar from its first render. The stack mounts a custom header in a later commit
 * than the screen, and the header's own registration reaches the list only after the list's first
 * frames are drawn, since `useSyncExternalStore` subscribes after paint; without this, the list
 * laid out under the bar and jumped down once the header mounted. The gallery's lists sit outside
 * it, so they get no bar.
 */
export function RootAppBar({ children }: { children: ReactNode }) {
  return <RootAppBarContext value={Platform.OS === 'android'}>{children}</RootAppBarContext>;
}

function useHeights(link: Link | undefined): AppBarHeights {
  const statusBarInset = useSafeAreaInsets().top;
  return link?.heights ?? defaultHeights(statusBarInset);
}

/** A scroll view's instance, or Legend List's ref: both reach the native scroll view this way. */
type Scrollable = { getScrollableNode?: () => unknown };

export type ListAppBar = {
  /** The bar's heights, for the list's top inset and its centered states. */
  heights: AppBarHeights;
  /** A ref for the list's scroll view, or Legend List's own ref, so the bar can follow it. */
  scrollRef: (scrollable: Scrollable | null) => () => void;
};

/**
 * The app bar over this screen's list, on Android's root screens; undefined elsewhere, such as on
 * iOS or in the gallery's previews.
 */
export function useListAppBar(): ListAppBar | undefined {
  const { key } = useRoute();
  const link = useLink(key);
  const root = use(RootAppBarContext);
  const heights = useHeights(link);
  const scrollRef = useCallback(
    (scrollable: Scrollable | null) => {
      const node = scrollable?.getScrollableNode?.() ?? (scrollable && findNodeHandle(scrollable));
      patch(key, { scrollViewTag: typeof node === 'number' ? node : undefined });
      return () => patch(key, { scrollViewTag: undefined });
    },
    [key],
  );
  return link?.bar || root ? { heights, scrollRef } : undefined;
}

/** The bar's heights over this screen, for a view that replaces its list; undefined with no bar. */
export function useAppBarHeights(): AppBarHeights | undefined {
  const { key } = useRoute();
  const link = useLink(key);
  const root = use(RootAppBarContext);
  const heights = useHeights(link);
  return link?.bar || root ? heights : undefined;
}

/** The stack's header on a root screen: the bar, following the list the screen registered. */
export function AppBarHeader({ routeKey, title }: { routeKey: string; title: string }) {
  const link = useLink(routeKey);
  const heights = useHeights(link);
  // Before the screen's first frame, so its list starts below the bar.
  useLayoutEffect(() => {
    patch(routeKey, { bar: true });
    return () => patch(routeKey, { bar: false });
  }, [routeKey]);
  return (
    <LargeAppBar
      title={title}
      scrollViewTag={link?.scrollViewTag}
      heights={heights}
      onHeightsChange={(next) => patch(routeKey, { heights: next })}
    />
  );
}
