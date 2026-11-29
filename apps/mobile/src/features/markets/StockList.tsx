// A list of stocks on Legend List v3, as record 0001 decides: recycled rows that read their own
// prices, so a tick never re-renders the list. The list holds the rows Legend List reports as
// visible while its screen is focused, as plan 006, Decision 3, decides.
//
// While the list loads, placeholder rows fill the screen under the list's header. When the list arrives,
// every row draws a placeholder over itself and one shared value fades them all out, starting once
// the first row is laid out and the price column is measured (Decision 13). An empty response or
// an error shows the screen's state view in the list's place, so pull to refresh still works.
import { LegendList, type ViewToken } from '@legendapp/list/react-native';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { ListedAsset } from '@/core/api';
import type { RowLayout } from './row/layout';
import { useQuoteSubscription } from '@/core/realtime';
import { useCapsuleInset } from '@/core/status';
import { SwipeGroup } from '@/ui/gestures';
import { largeTitleScroll, useListAppBar } from '@/ui/navigation';
import { SkeletonProvider, type ShimmerState } from '@/ui/skeleton';

import { RowCell } from './row/RowFrame';
import { StockRow } from './row/StockRow';
import { useRowLayout } from './row/useRowLayout';
import { PlaceholderRow, SkeletonFadeContext } from './skeleton/SkeletonRow';
import { useFadeIn } from './skeleton/useFadeIn';
import { useCollapseRoom } from './useCollapseRoom';
import { useEmptyHeight } from './useEmptyHeight';

// The stream batches subscription changes over the same window, so committing the visible ids
// more often than this would only re-render the list during a fling.
const VISIBLE_COMMIT_MS = 250;

type Item = { kind: 'asset'; asset: ListedAsset } | { kind: 'placeholder'; index: number };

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

export function StockList({
  assets,
  header,
  emptyView,
  shimmer,
  refreshing,
  onRefresh,
}: {
  /** The stocks in the order to show, or undefined while the list loads. */
  assets: readonly ListedAsset[] | undefined;
  /** The list's header, or a function that draws it from the rows' shared layout. */
  header?: ReactElement | ((layout: RowLayout | undefined) => ReactElement);
  /** What shows in the list's place when it's empty: the empty or error view. */
  emptyView?: ReactElement;
  /** Whether the placeholders' shimmer runs, from the screen's loading and connection state. */
  shimmer: ShimmerState;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { t } = useTranslation('common');
  const { theme } = useUnistyles();
  const window = useWindowDimensions();
  const isFocused = useIsFocused();
  const { visible, onViewableItemsChanged } = useVisibleIds();
  useQuoteSubscription(visible, isFocused);
  const { layout, templates, measure } = useRowLayout(assets ?? []);
  const { phase, fade, returns } = useFadeIn(assets, layout);
  // On Android the app bar draws over the list, which starts at the bar's expanded height.
  const appBar = useListAppBar();
  const top = appBar?.heights.expanded ?? 0;
  const collapse = useCollapseRoom(appBar, { focused: isFocused, refreshing });
  const empty = useEmptyHeight(appBar?.heights);
  // The capsule floats over the list's end, so the list makes room for it while it shows.
  const capsule = useCapsuleInset();
  const onLayout = (event: LayoutChangeEvent) => {
    empty.onLayout(event);
    collapse.onLayout(event);
  };

  // Enough placeholders to fill the screen.
  const placeholders = Math.ceil(window.height / theme.size.rowMinHeight);
  const items: Item[] =
    assets === undefined
      ? Array.from({ length: placeholders }, (_, index) => ({ kind: 'placeholder', index }))
      : assets.map((asset) => ({ kind: 'asset', asset }));
  const count = items.length;

  return (
    <SkeletonProvider state={phase === 'fading' ? 'frozen' : shimmer} showing={returns}>
      <SkeletonFadeContext value={fade}>
        {/* One swipe at a time across the list. */}
        <SwipeGroup>
          <LegendList
            ref={appBar?.scrollRef}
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
                    templates={templates}
                    loadingLabel={t('loading')}
                    fadeIn={returns > 0}
                  />
                </RowCell>
              );
            }}
            // Rows re-render when the shared layout changes, as when the measures first arrive.
            extraData={layout}
            onViewableItemsChanged={onViewableItemsChanged}
            ListHeaderComponent={
              <>
                {typeof header === 'function' ? header(layout) : header}
                {measure}
              </>
            }
            ListEmptyComponent={emptyView}
            contentInsetAdjustmentBehavior="automatic"
            onLayout={onLayout}
            onContentSizeChange={collapse.onContentSizeChange}
            style={styles.list}
            contentContainerStyle={
              count > 0
                ? styles.content(top, capsule + collapse.room)
                : empty.height
                  ? styles.empty(top, empty.height)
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

// Under the iOS large title, the list keeps its title upright in right-to-left layouts.
const styles = StyleSheet.create((theme) => ({
  list: { flex: 1, backgroundColor: theme.colors.bg, ...largeTitleScroll.scroll },
  // Below Android's app bar; 16 points under the card, plus the capsule while it shows.
  content: (top: number, bottom: number) => ({
    paddingTop: top,
    paddingBottom: theme.space[4] + bottom,
    ...largeTitleScroll.content,
  }),
  // The empty or error view, centered between the app bar or the large title and the tab bar.
  empty: (top: number, height: number) => ({
    paddingTop: top,
    height: top + height,
    ...largeTitleScroll.content,
  }),
  fill: { flexGrow: 1, ...largeTitleScroll.content },
}));
