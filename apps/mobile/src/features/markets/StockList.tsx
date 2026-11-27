// A list of stocks on Legend List v3, as record 0001 decides: recycled rows that read their own
// prices, so a tick never re-renders the list. The list holds the rows Legend List reports as
// visible while its screen is focused, as plan 006, Decision 3, decides.
//
// While the list loads, placeholder rows fill the screen under the caption. When the list arrives,
// every row draws a placeholder over itself and one shared value fades them all out, starting once
// the first row is laid out and the price column is measured (Decision 13). An empty response or
// an error shows the screen's state view in the list's place, so pull to refresh still works.
import { LegendList, type ViewToken } from '@legendapp/list/react-native';
import { useIsFocused } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Platform,
  RefreshControl,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';

import type { ListedAsset } from '@/core/api';
import { getDeviceSettings } from '@/core/i18n';
import { useMaxPriceDigits, useQuoteSubscription } from '@/core/realtime';
import { useCapsuleInset } from '@/core/status';
import { formatPercent, formatPrice } from '@/lib/format';
import { SwipeGroup } from '@/ui/gestures';
import { useTabBarClearance } from '@/ui/overlay';
import { duration, timing } from '@/ui/motion';
import { SkeletonProvider, type ShimmerState } from '@/ui/skeleton';

import { ARROWS } from './row/ChangeLabel';
import {
  PLACEHOLDER_PRICE_DIGITS,
  rowLayout,
  type RowLayout,
  type RowMeasures,
} from './row/layout';
import { RowCell } from './row/RowFrame';
import { RowMeasure } from './row/RowMeasure';
import { StockRow } from './row/StockRow';
import { PlaceholderRow, SkeletonFadeContext } from './skeleton/SkeletonRow';

// The stream batches subscription changes over the same window, so committing the visible ids
// more often than this would only re-render the list during a fling.
const VISIBLE_COMMIT_MS = 250;
// Built once on the JavaScript thread; the worklet captures the config itself.
const FADE = timing(duration.standard, 'fade');

/**
 * The height an empty list's view gets, so it centers between the title and the tab bar. On iOS
 * the list runs under the large title and the tab bar, so it's the list's height less both; on
 * Android the list already sits between the app bar and the tab bar, and fills its height.
 */
function useEmptyHeight() {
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

type Item = { kind: 'asset'; asset: ListedAsset } | { kind: 'placeholder'; index: number };

/**
 * The layout every row shares: a price column fitting the widest price in the list with one digit
 * to spare, and whether sparklines fit beside names of at least eight characters. Measured in the
 * rows' own text styles at the current text size and locale; a price wider than the spare room
 * widens every row's column at once.
 */
function useRowLayout(assets: readonly ListedAsset[]) {
  const { width, fontScale } = useWindowDimensions();
  const digits = useMaxPriceDigits(assets.map((asset) => asset.id));
  const [measures, setMeasures] = useState<RowMeasures>();

  const locale = getDeviceSettings().formattingLocale;
  const precision = Math.max(2, ...assets.map((asset) => asset.precision));
  // Tabular figures make every digit as wide as an 8.
  const template = (integerDigits: number) =>
    formatPrice(`${'8'.repeat(integerDigits)}.${'8'.repeat(precision)}`, { locale, precision });
  // Before any price arrives, as while placeholders show, the column assumes the placeholders'
  // prices, so they sit as real rows will.
  const integerDigits = digits > 0 ? digits : PLACEHOLDER_PRICE_DIGITS;
  const priceTemplate = template(integerDigits);
  const spareTemplate = template(integerDigits + 1);
  const changeTemplate = `${ARROWS.down}${formatPercent('-0.8888', { locale }).text}`;
  const symbols = [...new Set(assets.map((asset) => asset.symbol))];

  const measure = (
    <RowMeasure
      price={priceTemplate}
      spare={spareTemplate}
      change={changeTemplate}
      symbols={symbols}
      onMeasure={setMeasures}
    />
  );
  const layout: RowLayout | undefined = measures
    ? rowLayout({
        windowWidth: width,
        fontScale,
        measures,
        placeholder: { price: priceTemplate, change: changeTemplate },
      })
    : undefined;
  return { layout, measure };
}

/** The visible ids, committed at once and then at most every 250 ms while they keep changing. */
function useVisibleIds() {
  const [visible, setVisible] = useState<readonly string[]>([]);
  const pending = useRef<readonly string[] | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const flush = () => {
    if (pending.current) setVisible(pending.current);
    pending.current = undefined;
    timer.current = setTimeout(() => {
      timer.current = undefined;
      if (pending.current) flush();
    }, VISIBLE_COMMIT_MS);
  };

  const onViewableItemsChanged = ({ viewableItems }: { viewableItems: ViewToken<Item>[] }) => {
    pending.current = viewableItems.flatMap((token) =>
      token.item.kind === 'asset' ? [token.item.asset.id] : [],
    );
    if (!timer.current) flush();
  };

  return { visible, onViewableItemsChanged };
}

/**
 * Where the list is between its placeholders and its rows: placeholders while loading, a fade
 * while the arriving rows wear their placeholders, and rows. Cached data, an empty response or an
 * error skip the fade.
 */
function useFadeIn(assets: readonly ListedAsset[] | undefined, layout: RowLayout | undefined) {
  const [phase, setPhase] = useState<'placeholders' | 'fading' | 'rows'>(
    assets === undefined ? 'placeholders' : 'rows',
  );
  const [laidOut, setLaidOut] = useState(false);
  // Placeholders that return after the error or empty view fade in, as that view did; on launch
  // they show on the first frame.
  const [returned, setReturned] = useState(false);
  const progress = useSharedValue(1);

  if (assets === undefined && phase !== 'placeholders') {
    setPhase('placeholders');
    setLaidOut(false);
    setReturned(true);
  } else if (assets !== undefined && phase === 'placeholders') {
    setPhase(assets.length > 0 ? 'fading' : 'rows');
  }

  // The fade starts on the frame after the first row's layout, once the price column is measured.
  useEffect(() => {
    if (phase === 'placeholders') {
      progress.set(1);
      return;
    }
    if (phase !== 'fading' || !laidOut || !layout) return;
    progress.set(
      withTiming(0, FADE, (finished) => {
        if (finished) scheduleOnRN(setPhase, 'rows');
      }),
    );
  }, [phase, laidOut, layout, progress]);

  const fade = {
    active: phase === 'fading',
    progress,
    onRowLayout: () => setLaidOut(true),
  };
  return { phase, fade, returned };
}

export function StockList({
  assets,
  header,
  emptyView,
  shimmer,
  refreshing,
  onRefresh,
  onScrolledChange,
}: {
  /** The stocks in the order to show, or undefined while the list loads. */
  assets: readonly ListedAsset[] | undefined;
  header?: ReactElement;
  /** What shows in the list's place when it's empty: the empty or error view. */
  emptyView?: ReactElement;
  /** Whether the placeholders' shimmer runs, from the screen's loading and connection state. */
  shimmer: ShimmerState;
  refreshing: boolean;
  onRefresh: () => void;
  /** Called when the list leaves its top or returns to it. */
  onScrolledChange?: (scrolled: boolean) => void;
}) {
  const { t } = useTranslation('common');
  const { theme } = useUnistyles();
  const window = useWindowDimensions();
  const isFocused = useIsFocused();
  const { visible, onViewableItemsChanged } = useVisibleIds();
  useQuoteSubscription(visible, isFocused);
  const { layout, measure } = useRowLayout(assets ?? []);
  const { phase, fade, returned } = useFadeIn(assets, layout);
  const empty = useEmptyHeight();
  // The capsule floats over the list's end, so the list makes room for it while it shows.
  const capsule = useCapsuleInset();

  // Enough placeholders to fill the screen.
  const placeholders = Math.ceil(window.height / theme.size.rowMinHeight);
  const items: Item[] =
    assets === undefined
      ? Array.from({ length: placeholders }, (_, index) => ({ kind: 'placeholder', index }))
      : assets.map((asset) => ({ kind: 'asset', asset }));
  const count = items.length;

  const scrolled = useRef(false);
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = event.nativeEvent.contentOffset.y > 0;
    if (next === scrolled.current) return;
    scrolled.current = next;
    onScrolledChange?.(next);
  };

  return (
    <SkeletonProvider state={phase === 'fading' ? 'frozen' : shimmer}>
      <SkeletonFadeContext value={fade}>
        {/* One swipe at a time across the list. */}
        <SwipeGroup>
          <LegendList
            data={items}
            keyExtractor={(item) =>
              item.kind === 'asset' ? item.asset.id : `placeholder-${item.index}`
            }
            getItemType={(item) => item.kind}
            recycleItems
            // Rows mount on the first commit from the window's size, since their height is known,
            // rather than a frame later after layout.
            showImmediately
            estimatedItemSize={theme.size.rowMinHeight}
            renderItem={({ item, index }) => {
              const position = { first: index === 0, last: index === count - 1 };
              return item.kind === 'asset' ? (
                <StockRow asset={item.asset} position={position} layout={layout} />
              ) : (
                <RowCell position={position}>
                  <PlaceholderRow
                    index={item.index}
                    layout={layout}
                    loadingLabel={t('loading')}
                    fadeIn={returned}
                  />
                </RowCell>
              );
            }}
            // Rows re-render when the shared layout changes, as when the measures first arrive.
            extraData={layout}
            onViewableItemsChanged={onViewableItemsChanged}
            ListHeaderComponent={
              <>
                {header}
                {measure}
              </>
            }
            ListEmptyComponent={emptyView}
            onScroll={onScroll}
            scrollEventThrottle={16}
            contentInsetAdjustmentBehavior="automatic"
            onLayout={empty.onLayout}
            style={styles.list}
            contentContainerStyle={
              count > 0
                ? styles.content(capsule)
                : empty.height
                  ? { height: empty.height }
                  : styles.fill
            }
            scrollIndicatorInsets={{ bottom: capsule }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                // Legend List's own control isn't themed, so its colors are set here.
                tintColor={theme.colors.textSecondary}
                colors={[theme.colors.accent]}
                progressBackgroundColor={theme.colors.surfaceElevated}
              />
            }
          />
        </SwipeGroup>
      </SkeletonFadeContext>
    </SkeletonProvider>
  );
}

const styles = StyleSheet.create((theme) => ({
  list: { flex: 1, backgroundColor: theme.colors.bg },
  // 16 points under the card, plus the capsule while it shows.
  content: (capsule: number) => ({ paddingBottom: theme.space[4] + capsule }),
  // On Android, an empty list's view fills the space between the app bar and the tab bar.
  fill: { flexGrow: 1 },
}));
