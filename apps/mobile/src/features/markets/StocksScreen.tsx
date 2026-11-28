// Stocks: every stock in market-cap order, with live prices, as docs/design/ux-foundations.md,
// section 2, and plan 006's States on Stocks describe. The list is the screen's first scroll view,
// so the iOS large title collapses with it.
//
// - The order is the server's at launch and after a pull to refresh, and kept through every other
//   refetch, derived during render so new data never shows in the old order (Decision 9).
// - While the list loads, placeholder rows shimmer once loading has lasted 300 ms, and hold still
//   while the capsule shows a connection problem (Decision 13).
// - An error while connected shows the error view with Try again, which brings the placeholders
//   back while it retries; the capsule hides while the view shows (Decision 11). An empty market
//   shows the empty view. Both sit in the list's place, so pull to refresh works there too.
// - A pull reconnects, then refreshes once with rows on screen, or refetches otherwise; a failure
//   while the stream was live shows "Couldn't refresh" (Decision 10).
// - On Android the app bar takes `app-bar-scrolled` once the list leaves its top.
import { useIsFocused, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Text } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { RequestError, useAssetList, useRefreshAssetList, type ListedAsset } from '@/core/api';
import { useReconnectNow } from '@/core/realtime';
import { useCapsule, useFullScreenState, usePostNotice } from '@/core/status';
import type { ShimmerState } from '@/ui/skeleton';
import { StateView } from '@/ui/state';

import { RowMenuProvider } from './menu/RowMenuProvider';
import { keepOrder } from './order';
import { StockList } from './StockList';

type Pull =
  | { phase: 'idle' }
  /** Refreshing the list once, with rows on screen. */
  | { phase: 'pulling'; since: number }
  /** The refresh succeeded; its data is on its way from the cache. */
  | { phase: 'landed'; since: number }
  /** Refetching the query, with placeholders or a state view on screen. */
  | { phase: 'refetching' };

/**
 * The stocks in the order to show: the incoming order at launch and after a pull lands, the
 * current one otherwise. Derived in render, so the order always matches the data it shows.
 */
function useOrderedAssets(data: ListedAsset[] | undefined, landed: boolean, onLanded: () => void) {
  const [shown, setShown] = useState<{ data?: ListedAsset[]; order: readonly string[] }>({
    order: [],
  });
  let { order } = shown;
  if (data && (data !== shown.data || landed)) {
    order = keepOrder(
      shown.order,
      data.map((asset) => asset.id),
      landed,
    );
    setShown({ data, order });
    if (landed) onLanded();
  }
  if (!data) return undefined;
  const byId = new Map(data.map((asset) => [asset.id, asset]));
  return order.flatMap((id) => byId.get(id) ?? []);
}

export function StocksScreen() {
  const { t } = useTranslation(['markets', 'common']);
  const { theme } = useUnistyles();
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const list = useAssetList();
  const reconnectNow = useReconnectNow();
  const refreshList = useRefreshAssetList();
  const postNotice = usePostNotice();
  const { message } = useCapsule();

  const [pull, setPull] = useState<Pull>({ phase: 'idle' });
  const [retrying, setRetrying] = useState(false);
  // The pull lands with any list written since it started: its own refresh, or a refetch that
  // wrote after it, so the spinner always ends and the order adopted is the server's latest.
  const landed = pull.phase === 'landed' && list.dataUpdatedAt >= pull.since;
  const assets = useOrderedAssets(list.data, landed, () => setPull({ phase: 'idle' }));

  const hasRows = assets !== undefined && assets.length > 0;
  const failed = !list.data && list.isError && list.fetchStatus === 'idle' && !retrying;
  const empty = assets !== undefined && assets.length === 0;
  const loading = !assets && !failed;

  useFullScreenState(failed && isFocused);

  // The capsule explains a connection problem, so the placeholders hold still while it shows one.
  const problem = message !== undefined && message !== 'live' && message !== 'refreshFailed';
  const shimmer: ShimmerState =
    loading && list.fetchStatus === 'fetching' && !problem && isFocused ? 'running' : 'stopped';

  const onRefresh = () => {
    reconnectNow();
    if (hasRows) {
      const since = Date.now();
      setPull({ phase: 'pulling', since });
      refreshList().then(
        () => setPull({ phase: 'landed', since }),
        (error: unknown) => {
          setPull({ phase: 'idle' });
          // While the stream isn't live, the capsule already explains the outage.
          if (error instanceof RequestError && error.whileLive) postNotice();
        },
      );
      return;
    }
    setPull({ phase: 'refetching' });
    void list.refetch().finally(() => setPull({ phase: 'idle' }));
  };

  // A pull that refetches ends its spinner once the request completes or pauses offline.
  const refreshing =
    pull.phase === 'pulling' ||
    pull.phase === 'landed' ||
    (pull.phase === 'refetching' && list.fetchStatus !== 'paused');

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

  const emptyView = failed ? (
    <StateView
      icon="error"
      title={t('markets:states.error.title')}
      body={t('markets:states.error.body')}
      action={{ label: t('common:tryAgain'), onPress: onTryAgain }}
    />
  ) : empty ? (
    <StateView
      icon="market"
      title={t('markets:states.empty.title')}
      body={t('markets:states.empty.body')}
      accessibilityAction={{ label: t('markets:states.empty.checkAgain'), onActivate: onRefresh }}
    />
  ) : undefined;

  return (
    <RowMenuProvider>
      <StockList
        assets={failed ? [] : assets}
        header={failed || empty ? undefined : <Text style={styles.caption}>{t('caption')}</Text>}
        emptyView={emptyView}
        shimmer={shimmer}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onScrolledChange={setScrolled}
      />
    </RowMenuProvider>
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
