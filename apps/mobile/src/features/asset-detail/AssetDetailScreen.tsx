// The stock detail screen, as plan 007 builds it from docs/design/ux-foundations.md, section 3:
// the header with the live price, the chart with its range selector, the 24-hour stats and About,
// in one scroll view under the native header with the symbol and the star. Plan 009 removed the
// footnote, since every price shows its currency.
//
// - The stock comes from the list cache on the first frame, so a row's price, title and tiles show
//   at once; About waits for the detail. A cold link shows skeletons until the detail arrives.
// - The screen holds its stock on the stream while it's focused.
// - An unknown id opens Stocks, with no message.
// - The scroll view sits in Gesture Handler's native gesture, so the chart's scrub can keep it
//   from scrolling while a held press scrubs.
import type { Range } from '@markets/contracts';
import { useIsFocused, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, RefreshControl, ScrollView, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { RequestError, useAssetDetail, useAssetList, useRefreshDetail } from '@/core/api';
import { useQuoteSubscription, useReconnectNow } from '@/core/realtime';
import { useFullScreenState, usePostNotice } from '@/core/status';
import { retryFailedLogos } from '@/ui/logo';
import { useScreenBottomInset } from '@/ui/overlay';
import { StateView } from '@/ui/state';

import { ChartSection } from './chart/ChartSection';
import { useScrubStore } from './chart/scrub';
import { useRangeView } from './chart/useRangeView';
import { DetailChrome } from './DetailChrome';
import { PriceHeader } from './header/PriceHeader';
import { FadeFromSkeleton } from './skeleton/FadeFromSkeleton';
import { About } from './stats/About';
import { StatTiles } from './stats/StatTiles';

type Params = { id: string; fail?: string };

/**
 * The route's screen. A screen loaded for one stock can be shown for another: iOS's long-press
 * preview loads the row's detail screen in advance, and opening a different row then reuses it with
 * the new id. Keying the content by the id starts its state afresh, so one stock's chart, range and
 * scrub never carry over to the next.
 */
export function AssetDetailScreen() {
  const { id, fail } = useLocalSearchParams<Params>();
  return <AssetDetail key={id} id={id} fail={fail} />;
}

function AssetDetail({ id, fail }: Params) {
  const { t } = useTranslation(['asset-detail', 'common']);
  const { theme } = useUnistyles();
  const navigation = useNavigation();
  const router = useRouter();
  const isFocused = useIsFocused();

  const list = useAssetList();
  const detail = useAssetDetail(id);
  const listed = list.data?.find((asset) => asset.id === id);
  // The detail is newer once it arrives, its market cap included.
  const asset = detail.data ?? listed;
  const view = useRangeView(id);
  const scrub = useScrubStore();
  const scrollGesture = useMemo(() => Gesture.Native(), []);

  // An unknown id opens Stocks: at once when the cached list lacks it, or when the detail answers
  // not found.
  const notFound =
    (detail.error instanceof RequestError && detail.error.status === 404) ||
    (list.data !== undefined && !listed && detail.data === undefined);
  // Everything failed while connected: the detail answered with an error and no cached list names
  // the stock.
  const failed = !asset && detail.isError && !notFound;
  useQuoteSubscription([id], isFocused && !!asset && !notFound && !failed);
  // The error view centers between the header and the tab bar. On iOS the scroll view runs under
  // both, so it takes the scroll view's height less theirs, as the lists' empty views do; on Android
  // the scroll view sits between them, and the view fills it.
  const headerHeight = useHeaderHeight();
  const tabBar = useScreenBottomInset();
  const [viewport, setViewport] = useState<number>();
  const errorHeight =
    Platform.OS === 'ios' && viewport !== undefined ? viewport - headerHeight - tabBar : undefined;
  useFullScreenState(failed && isFocused);

  // Pull to refresh reconnects, then reloads the detail and the selected range once each.
  const reconnectNow = useReconnectNow();
  const refreshDetail = useRefreshDetail();
  const postNotice = usePostNotice();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = () => {
    reconnectNow();
    // A failed logo in the bar loads again on a pull, as in the lists (plan 009, Decision 4).
    retryFailedLogos();
    setRefreshing(true);
    refreshDetail(id, view.selected).then(
      () => setRefreshing(false),
      (error: unknown) => {
        setRefreshing(false);
        // While the stream isn't live, the capsule already explains the outage.
        if (error instanceof RequestError && error.whileLive) postNotice();
      },
    );
  };

  // Android's app bar takes `app-bar-scrolled` once the content scrolls under it, as on Stocks.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    navigation.setOptions({
      headerStyle: { backgroundColor: scrolled ? theme.colors.appBarScrolled : theme.colors.bg },
    });
  }, [navigation, scrolled, theme.colors.appBarScrolled, theme.colors.bg]);

  // An unknown id returns to the Stocks tab's root, dismissing the screens above it, so no second
  // Stocks screen lands on the stack with a back button.
  useEffect(() => {
    if (notFound) router.dismissTo('/');
  }, [notFound, router]);
  if (notFound) return null;

  // The header's range trails the selection until the new range's data arrives or 300 ms pass.
  const settled = view.phase === 'ready' || view.phase === 'waiting';
  const headerRange: Range = view.shown && settled ? view.shown.range : view.selected;
  const base =
    view.shown && view.shown.range === headerRange && headerRange !== '1D'
      ? view.shown.history.points[0]?.price
      : undefined;

  const sector = asset ? t(`sector.${asset.sector}`, { defaultValue: '' }) || undefined : undefined;

  return (
    <>
      <DetailChrome id={id} symbol={asset?.symbol} name={asset?.name} logoUrl={asset?.logoUrl} />
      <GestureDetector gesture={scrollGesture}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          style={styles.screen}
          // Only the error view fills the screen; content keeps its own height.
          contentContainerStyle={failed ? styles.error(errorHeight) : styles.content}
          onLayout={(event) => setViewport(event.nativeEvent.layout.height)}
          scrollEventThrottle={16}
          // Only Android's app bar changes color; iOS keeps the system's scroll-edge effect.
          onScroll={
            Platform.OS === 'android'
              ? (event) => {
                  const next = event.nativeEvent.contentOffset.y > 0;
                  if (next !== scrolled) setScrolled(next);
                }
              : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.textSecondary}
              colors={[theme.colors.accent]}
              progressBackgroundColor={theme.colors.surfaceElevated}
            />
          }
        >
          {failed ? (
            <StateView
              icon="error"
              title={t('error.title')}
              body={t('error.body')}
              action={{ label: t('common:tryAgain'), onPress: () => void detail.refetch() }}
            />
          ) : (
            // A cold link shows the skeleton until the stock is known, then fades it into the content.
            <FadeFromSkeleton
              ready={asset !== undefined}
              fetching={detail.fetchStatus === 'fetching'}
            >
              {asset ? (
                <>
                  <PriceHeader
                    asset={{ id, name: asset.name, sector, precision: asset.precision }}
                    range={headerRange}
                    base={base}
                    unavailable={!settled}
                    scrub={scrub}
                  />
                  <ChartSection
                    id={id}
                    precision={asset.precision}
                    view={view}
                    scrub={scrub}
                    scrollGesture={scrollGesture}
                    fail={fail === 'chart'}
                  />
                  <StatTiles id={id} precision={asset.precision} marketCap={asset.marketCap} />
                  <About
                    description={detail.data?.description}
                    language={detail.data?.descriptionLanguage}
                    failed={detail.isError && !detail.data}
                    fetching={detail.fetchStatus === 'fetching'}
                    onRetry={() => void detail.refetch()}
                  />
                </>
              ) : null}
            </FadeFromSkeleton>
          )}
          {failed ? null : <View style={styles.bottom} />}
        </ScrollView>
      </GestureDetector>
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  // No flex growth: on iOS the scroll view spans the whole screen under the bars, so growing would
  // add the screen's leftover height below About as empty space.
  content: { paddingTop: 16, gap: 24 },
  // The full-screen error view: the visible height on iOS, the scroll view's on Android.
  error: (height: number | undefined) => (height === undefined ? { flexGrow: 1 } : { height }),
  bottom: { height: 32 },
}));
