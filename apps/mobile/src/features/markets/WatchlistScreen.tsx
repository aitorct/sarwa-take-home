// The Watchlist: the starred stocks, newest first, in the same live rows as Stocks, as
// docs/design/ux-foundations.md, section 4, describes. Removing a stock here slides its row out and
// closes the gap, as plan 008, Decisions 2 and 3, describe: the store drops the stock at once, so
// every other screen updates, while this screen keeps the row, frozen, until it has gone.
//
// - A swipe records the leaving row in the callback that removes the stock from the store, so
//   every commit holds the row until its slot has closed.
// - The menu's removal waits for the menu to close, then slides the row out from rest; a screen
//   reader's removal slides it out at once.
// - Only the focused screen animates. Removals made elsewhere apply at once, and the leaving set
//   clears when the screen blurs, or for an entry that never reports gone.
// - With nothing starred, the empty state shows on the first frame, whatever the list's request is
//   doing; when the last row leaves, it fades in as the card fades out.
// - Otherwise the states follow Stocks': placeholders while the list loads, one per starred stock,
//   holding still while the capsule shows a problem; the error view with Try again for a failure
//   while connected; pull to refresh while there are rows; and the Android app bar's color.
import { router, useIsFocused, useNavigation } from 'expo-router';
import { StackActions } from 'expo-router/react-navigation';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Platform,
  Text,
  useWindowDimensions,
  type HostInstance,
} from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useAssetList, type ListedAsset } from '@/core/api';
import { showsProblem, useCapsule, useFullScreenState } from '@/core/status';
import { useWatchedIds, watchlistStore } from '@/features/watchlist';
import { duration, useMotionPreference } from '@/ui/motion';
import type { ShimmerState } from '@/ui/skeleton';
import { StateView } from '@/ui/state';

import { RowMenuProvider } from './menu/RowMenuProvider';
import { menuCloseMs } from './menu/menuClose';
import { useListRefresh } from './useListRefresh';
import { focusTarget, RowFocusContext, type RowFocus } from './watchlist/focus';
import { isGoing, sameIds, withLeaving } from './watchlist/leaving';
import { RemovalContext, type Removal, type RemovalVia } from './watchlist/removal';
import { useLeaving, type Leaving } from './watchlist/useLeaving';
import { WatchlistList } from './watchlist/WatchlistList';

/** The longest a removal takes: the longest menu wait, the slide's fade and the slot closing. */
const REMOVAL_MS =
  Math.max(menuCloseMs(false), menuCloseMs(true)) + duration.fast + duration.standard;
/** An entry that hasn't reported gone by then is dropped, so no row stays on screen for good. */
export const LEAVING_TIMEOUT_MS = 2 * REMOVAL_MS;

/** How long TalkBack takes to move its own focus after the focused row has gone. */
const TALKBACK_SETTLE_MS = 500;

/** The ids to show, kept across renders so a leaving row stays where it was. */
function useShownIds(ids: readonly string[], leaving: Leaving) {
  const [shown, setShown] = useState<readonly string[]>(ids);
  const next = withLeaving(shown, ids, new Set(leaving.keys()));
  if (!sameIds(next, shown)) setShown(next);
  return next;
}

export function WatchlistScreen() {
  const { t } = useTranslation(['markets', 'watchlist', 'common']);
  const { theme } = useUnistyles();
  const navigation = useNavigation();
  const window = useWindowDimensions();
  const list = useAssetList();
  const ids = useWatchedIds();
  const isFocused = useIsFocused();
  const reduced = useMotionPreference();
  const { message } = useCapsule();
  const { leaving, begin, exitAfter, end } = useLeaving({
    focused: isFocused,
    timeoutMs: LEAVING_TIMEOUT_MS,
  });

  const shownIds = useShownIds(ids, leaving);
  const byId = new Map((list.data ?? []).map((asset) => [asset.id, asset]));
  const rows: ListedAsset[] = shownIds.flatMap((id) => byId.get(id) ?? []);
  const staying = rows.filter((asset) => !isGoing(leaving.get(asset.id), reduced)).length;

  const [retrying, setRetrying] = useState(false);
  const failed = !list.data && list.isError && list.fetchStatus === 'idle' && !retrying;
  const loading = !list.data && !failed;
  // No row stays: nothing starred, or nothing starred the market still lists. A row still waiting
  // for its menu to close stays until it starts going.
  const empty = staying === 0 && (ids.length === 0 || list.data !== undefined);
  // The empty state is there from the first frame only when the screen opened with it.
  const [openedEmpty] = useState(empty);
  const [hadContent, setHadContent] = useState(!empty);
  if (!empty && !hadContent) setHadContent(true);

  useFullScreenState(failed && !empty && isFocused);

  const pull = useListRefresh(list, staying > 0);
  if (pull.landed) pull.settle();
  // Pull to refresh isn't offered while the list is empty. A scroll view rebuilds its content when
  // its refresh control comes or goes, so the control stays while the screen is in view and goes
  // once it isn't, rather than remounting the last row as it leaves.
  const [offersRefresh, setOffersRefresh] = useState(!empty);
  if (!offersRefresh && !empty) setOffersRefresh(true);
  if (offersRefresh && empty && !isFocused) setOffersRefresh(false);

  // The capsule explains a connection problem, so the placeholders hold still while it shows one.
  const problem = showsProblem(message);
  const shimmer: ShimmerState =
    loading && list.fetchStatus === 'fetching' && !problem && isFocused ? 'running' : 'stopped';
  // One placeholder per starred stock, enough to fill the screen at most.
  const placeholders = Math.min(ids.length, Math.ceil(window.height / theme.size.rowMinHeight));

  const onTryAgain = () => {
    setRetrying(true);
    void list.refetch().finally(() => setRetrying(false));
  };

  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    navigation.setOptions({
      headerStyle: { backgroundColor: scrolled ? theme.colors.appBarScrolled : theme.colors.bg },
    });
  }, [navigation, scrolled, theme.colors.appBarScrolled, theme.colors.bg]);

  // A screen reader's removal moves focus once the row has gone and, on iOS, once the
  // confirmation has been spoken (plan 008, Decision 8).
  const rowNodes = useRef(new Map<string, HostInstance>());
  const emptyTitle = useRef<HostInstance | null>(null);
  const focusAfter = useRef<{
    id: string;
    index: number;
    gone: boolean;
    spoken: boolean;
    /** The confirmation, so only its own end counts as spoken, not another announcement's. */
    text: string;
  }>(null);
  const rowFocus: RowFocus = {
    register: (id, node) => {
      if (node) rowNodes.current.set(id, node);
      else rowNodes.current.delete(id);
    },
  };
  const [focusCheck, setFocusCheck] = useState(0);
  // Rows on screen, which have registered their elements; hidden starred ids have none.
  const renderedIds = rows.map((asset) => asset.id);
  const moveFocus = useEffectEvent(() => {
    const pending = focusAfter.current;
    if (!pending?.gone || !pending.spoken) return;
    focusAfter.current = null;
    const target = focusTarget(renderedIds, pending.id, pending.index);
    const node = target ? rowNodes.current.get(target) : undefined;
    if (node) {
      // TalkBack moves its focus on its own once the focused row has gone, after a short wait, so
      // on Android the move comes after that, or TalkBack's would replace it.
      const timer = setTimeout(
        () => AccessibilityInfo.sendAccessibilityEvent(node, 'focus'),
        Platform.OS === 'android' ? TALKBACK_SETTLE_MS : 0,
      );
      return () => clearTimeout(timer);
    }
    // The empty state's title, once its fade has ended; under reduced motion it shows at once.
    const timer = setTimeout(
      () => {
        if (emptyTitle.current) {
          AccessibilityInfo.sendAccessibilityEvent(emptyTitle.current, 'focus');
        }
      },
      reduced ? 0 : duration.fast + duration.standard,
    );
    return () => clearTimeout(timer);
  });
  // Runs when a removal's row has gone or its confirmation has been spoken.
  useEffect(() => moveFocus(), [focusCheck]);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const subscription = AccessibilityInfo.addEventListener('announcementFinished', (event) => {
      if (!focusAfter.current || event.announcement !== focusAfter.current.text) return;
      focusAfter.current.spoken = true;
      setFocusCheck((count) => count + 1);
    });
    return () => subscription.remove();
  }, []);
  const onClosed = (id: string) => {
    end(id);
    if (focusAfter.current?.id === id) {
      focusAfter.current.gone = true;
      setFocusCheck((count) => count + 1);
    }
  };

  // A committed swipe: its row is already sliding out. Under reduced motion its slot has already
  // closed on the UI thread, so the row goes in the store's commit, with no leaving entry, and the
  // only row's card gives way to the empty state in that same commit.
  const onLeave = (id: string) => {
    if (isFocused && !reduced) begin(id, 'sliding');
  };
  const removal: Removal = {
    remove: (id: string, via: RemovalVia) => {
      if (isFocused && via === 'menu') {
        // The row stays at rest while the menu closes, then slides out.
        begin(id, 'waiting');
        exitAfter(id, menuCloseMs(reduced));
      } else if (isFocused) {
        begin(id, 'exiting');
        focusAfter.current = {
          id,
          index: renderedIds.indexOf(id),
          gone: false,
          // Android speaks the confirmation before the focus move; iOS reports when it's done.
          spoken: Platform.OS !== 'ios',
          text: t('watchlist:announce.removed'),
        };
      }
      watchlistStore.getState().remove(id);
    },
  };

  // Opens the Stocks list itself. A detail left open in that tab is dismissed first, as the tab bar
  // does when its selected tab is tapped: navigating alone would push a second list over it, and
  // `dismissTo` doesn't cross tabs.
  const browseStocks = () => {
    const tabs = navigation.getParent();
    const stocks = tabs?.getState()?.routes.find((route) => route.name === '(stocks)')?.state;
    if (stocks?.key) tabs?.dispatch({ ...StackActions.popToTop(), target: stocks.key });
    router.navigate('/');
  };

  const emptyView = empty ? (
    <StateView
      icon="watchlistEmpty"
      title={t('watchlist:empty.title')}
      body={t('watchlist:empty.body')}
      action={{ label: t('watchlist:empty.action'), onPress: browseStocks }}
      // On the first frame when the screen opened empty; otherwise it replaces content, and as
      // the last row leaves it fades in while the card fades out.
      // Under reduced motion it replaces the card in one commit.
      entering={reduced || (openedEmpty && !hadContent) ? 'none' : 'fade'}
      fadeDelayMs={!reduced && rows.length > 0 ? duration.fast : 0}
      titleRef={emptyTitle}
    />
  ) : failed ? (
    <StateView
      icon="error"
      title={t('markets:states.error.title')}
      body={t('markets:states.error.body')}
      action={{ label: t('common:tryAgain'), onPress: onTryAgain }}
    />
  ) : undefined;

  return (
    <RemovalContext value={removal}>
      <RowFocusContext value={rowFocus}>
        <RowMenuProvider onRemove={(id) => removal.remove(id, 'menu')}>
          <WatchlistList
            assets={empty ? rows : loading ? undefined : failed ? [] : rows}
            placeholders={placeholders}
            market={list.data ?? []}
            leaving={leaving}
            // The last row's card keeps its caption while both fade out.
            header={
              rows.length > 0 || (loading && !empty) ? (
                <Text style={styles.caption}>{t('markets:caption')}</Text>
              ) : undefined
            }
            emptyView={emptyView}
            shimmer={shimmer}
            refreshing={pull.refreshing}
            focused={isFocused}
            onRefresh={offersRefresh ? pull.onRefresh : undefined}
            onScrolledChange={setScrolled}
            onLeave={onLeave}
            onClosed={onClosed}
          />
        </RowMenuProvider>
      </RowFocusContext>
    </RemovalContext>
  );
}

const styles = StyleSheet.create((theme) => ({
  caption: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    paddingHorizontal: theme.space[4],
    paddingBottom: theme.space[3],
  },
}));
