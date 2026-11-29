// One long-press menu per screen on Android, as plan 008, Decision 6, describes: a row's long-press
// measures the row and opens the menu at its end edge, with the watch toggle and "Open". The items
// are fixed when the menu opens, so a label never changes while the menu closes, and the row stays
// pressed while its menu is open. A menu closed with no choice returns a screen reader's focus to
// its row. On iOS each row carries its own Link.Menu, and the provider renders nothing of its own.
//
// A Biggest moves tile opens the same menu at its start edge, so the menu hangs under the tile
// rather than past it, and only the element that opened the menu stays pressed, not the same
// stock's row in the list (plan 009).
import { useRouter } from 'expo-router';
import {
  createContext,
  use,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Platform, View, type HostInstance } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { watchlistStore } from '@/features/watchlist';
import { useLayoutDirection } from '@/ui/direction';
import { feedback } from '@/ui/motion';
import { RowMenu, type RowMenuProps } from '@/ui/native';

type RowMenuAnchor = NonNullable<RowMenuProps['anchor']>;
type RowMenuItem = RowMenuProps['items'][number];

/** Which edge of the long-pressed element the menu hangs from: a row's end, or a tile's start. */
export type RowMenuEdge = 'start' | 'end';

type RowMenuApi = {
  /** Opens the menu for a stock, at the edge of the element the ref points to. */
  open: (
    id: string,
    row: RefObject<HostInstance | null>,
    edge: RowMenuEdge,
    toggle: () => void,
  ) => void;
  /** Follows which stock's menu is open, so only the rows it concerns re-render. */
  subscribe: (listener: () => void) => () => void;
  openId: () => string | undefined;
  /** The element the open menu belongs to. */
  openRow: () => RefObject<HostInstance | null> | undefined;
};

const RowMenuContext = createContext<RowMenuApi | null>(null);

/** The screen's menu, or null outside a provider, as in the gallery. */
export function useRowMenu(): RowMenuApi | null {
  return use(RowMenuContext);
}

const NONE = () => () => {};

/** Whether this stock's menu is open, and, given the element, whether that element opened it. */
export function useIsMenuOpen(id: string, row?: RefObject<HostInstance | null>): boolean {
  const menu = use(RowMenuContext);
  return useSyncExternalStore(
    menu?.subscribe ?? NONE,
    () => menu?.openId() === id && (row === undefined || menu.openRow() === row),
  );
}

type Open = {
  id: string;
  watched: boolean;
  toggle: () => void;
  anchor: RowMenuAnchor;
  row: RefObject<HostInstance | null>;
};

export function RowMenuProvider({
  onRemove,
  children,
}: {
  /**
   * Called for "Remove from Watchlist" at the action; the Watchlist then waits for the menu to
   * close before the row slides out. Without it, the menu toggles the store at once, as in Stocks.
   */
  onRemove?: (id: string) => void;
  children: ReactNode;
}) {
  const { t } = useTranslation(['watchlist', 'markets']);
  const router = useRouter();
  const rtl = useLayoutDirection() === 'rtl';
  const root = useRef<HostInstance>(null);
  const [open, setOpen] = useState<Open | null>(null);
  // Whether the open menu's item was chosen, so dismissing it otherwise refocuses the row.
  const chosen = useRef(false);
  // The open stock for rows, outside React state, so opening the menu re-renders only its row.
  const openId = useRef<string | undefined>(undefined);
  const openRow = useRef<RefObject<HostInstance | null> | undefined>(undefined);
  const listeners = useRef(new Set<() => void>());
  const show = (next: Open | null) => {
    openId.current = next?.id;
    openRow.current = next?.row;
    setOpen(next);
    listeners.current.forEach((listener) => listener());
  };

  const api = useMemo<RowMenuApi>(
    () => ({
      open: (id, row, edge, toggle) => {
        const screen = root.current;
        const target = row.current;
        if (!screen || !target) return;
        screen.measureInWindow((sx, sy, sw) => {
          target.measureInWindow((x, y, width, height) => {
            // The element's start or end edge, as a distance from the screen's start edge.
            const start = rtl ? sx + sw - (x + width) : x - sx;
            const end = rtl ? sx + sw - x : x + width - sx;
            feedback.menuOpen.play();
            chosen.current = false;
            show({
              id,
              toggle,
              watched: watchlistStore.getState().ids.includes(id),
              anchor: { x: edge === 'start' ? start : end, y: y - sy, height },
              row,
            });
          });
        });
      },
      subscribe: (listener) => {
        listeners.current.add(listener);
        return () => listeners.current.delete(listener);
      },
      openId: () => openId.current,
      openRow: () => openRow.current,
    }),
    // The api reads refs and the layout direction; `show` only sets state and calls listeners.
    [rtl],
  );

  const onDismiss = () => {
    const row = open?.row.current;
    show(null);
    if (chosen.current || !row) return;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((enabled) => {
        if (enabled) AccessibilityInfo.sendAccessibilityEvent(row, 'focus');
      })
      .catch(() => undefined);
  };
  const choose = (run: () => void) => () => {
    chosen.current = true;
    run();
  };

  const items: RowMenuItem[] = open
    ? [
        open.watched
          ? {
              key: 'remove',
              label: t('watchlist:actions.remove'),
              icon: 'starFilled',
              onPress: choose(() => {
                feedback.toggleOff.play();
                if (onRemove) onRemove(open.id);
                else open.toggle();
              }),
            }
          : {
              key: 'add',
              label: t('watchlist:actions.add'),
              icon: 'star',
              onPress: choose(() => {
                feedback.toggleOn.play();
                open.toggle();
              }),
            },
        {
          key: 'open',
          label: t('markets:menu.open'),
          icon: 'open',
          onPress: choose(() => router.push({ pathname: '/asset/[id]', params: { id: open.id } })),
        },
      ]
    : [];

  // iOS keeps the screen's scroll view first, so the large title collapses with it.
  if (Platform.OS !== 'android') return children;
  return (
    <RowMenuContext value={api}>
      <View ref={root} style={styles.root} collapsable={false}>
        {children}
        <RowMenu
          anchor={open?.anchor ?? null}
          direction={rtl ? 'rtl' : 'ltr'}
          items={items}
          onDismiss={onDismiss}
        />
      </View>
    </RowMenuContext>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
