// The Watchlist's list, as record 0012 decides: every row in one card inside a scroll view, with no
// virtualization, so a leaving row's slot can close on the UI thread and the rows below and the
// card's edge move in the same layout pass. Viewport measurements pause while slots close. The rows' shared layout is measured from the whole market, as
// Stocks measures it, so a leaving row never changes it (plan 008, Decision 4).
//
// - A spacer after the card holds the content's height while slots close, so the scroll offset
//   never moves (closing.ts). The card draws its own corners and clips its rows, so removing the
//   first or the last row never changes a corner.
// - While the list loads, placeholder rows fill the card, one per starred stock, and fade into the
//   rows as Stocks' do (plan 006, Decision 13).
// - The empty or error view centers between the title and the tab bar. While the last row's card
//   fades out beneath it, it sits over the content, so the fading card moves nothing.
// - On Android the app bar draws over the list, which starts at the bar's expanded height.
import { useCallback, useEffect, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Platform,
  RefreshControl,
  ScrollView,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-screens/experimental';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { scheduleOnUI, scheduleOnRN } from 'react-native-worklets';

import type { ListedAsset } from '@/core/api';
import { useCapsuleInset } from '@/core/status';
import { SwipeGroup } from '@/ui/gestures';
import { useMotionPreference } from '@/ui/motion';
import { largeTitleScroll, useListAppBar, type ListAppBar } from '@/ui/navigation';
import { useTabBarClearance } from '@/ui/overlay';
import { SkeletonProvider, type ShimmerState } from '@/ui/skeleton';

import { RowCell } from '../row/RowFrame';
import { StockRow } from '../row/StockRow';
import { useRowLayout } from '../row/useRowLayout';
import { PlaceholderRow, SkeletonFadeContext } from '../skeleton/SkeletonRow';
import { useFadeIn } from '../skeleton/useFadeIn';
import { useCollapseRoom } from '../useCollapseRoom';
import { useViewport, ViewportQuotes, ViewportContext } from '../viewport';
import { currentSpacer, resetSpacer, setContent, settle, useClosing } from './closing';
import { ClosingContext, Collapse } from './Collapse';
import { isGoing, type LeavingPhase } from './leaving';

export function WatchlistList({
  assets,
  placeholders,
  market,
  leaving,
  header,
  emptyView,
  refreshableError = false,
  inTab = false,
  shimmer,
  refreshing,
  focused,
  onRefresh,
  onLeave,
  onClosed,
}: {
  /** The rows to show, leaving ones included, or undefined while the list loads. */
  assets: readonly ListedAsset[] | undefined;
  /** How many placeholder rows stand in while the list loads. */
  placeholders: number;
  /** Every stock in the market, which the rows' shared layout is measured from. */
  market: readonly ListedAsset[];
  leaving: ReadonlyMap<string, LeavingPhase>;
  header?: ReactElement;
  /** The empty or error view, shown over the content. */
  emptyView?: ReactElement;
  refreshableError?: boolean;
  /** The screen's native bars surround the list. The gallery supplies its own frame. */
  inTab?: boolean;
  shimmer: ShimmerState;
  refreshing: boolean;
  /** Whether the screen is in view; the space kept below the card goes once it isn't. */
  focused: boolean;
  /** Pull to refresh, offered only while there are rows. */
  onRefresh?: () => void;
  onLeave: (id: string) => void;
  onClosed: (id: string) => void;
}) {
  const { t } = useTranslation('common');
  const { theme } = useUnistyles();
  const { layout, templates, measure } = useRowLayout(market);
  const { phase, fade, returns } = useFadeIn(assets, layout);
  const capsule = useCapsuleInset();
  const appBar = useListAppBar();
  const viewport = useViewport(assets, focused, appBar?.heights, leaving.size > 0);
  const reportOffset = viewport.scroll;
  const lastReport = useSharedValue(0);
  const attachBar = emptyView ? undefined : appBar?.scrollRef;
  const attach = useCallback(
    (scroll: Animated.ScrollView | null) => {
      viewport.setRoot(scroll?.getNativeScrollRef() ?? undefined);
      return attachBar?.(scroll);
    },
    [attachBar, viewport],
  );
  const top = appBar?.heights.expanded ?? 0;
  const collapse = useCollapseRoom(appBar, { focused, refreshing });
  const onLayout = (event: LayoutChangeEvent) => {
    viewport.schedule();
    collapse.onLayout(event);
  };
  const closing = useClosing();
  const reduced = useMotionPreference();

  const rows = assets ?? [];
  const going = (id: string) => isGoing(leaving.get(id), reduced);
  const staying = rows.filter((asset) => !going(asset.id));
  // The first row that stays drops its separator as soon as the rows above it start leaving.
  const firstStaying = staying[0]?.id;
  // Rows can return after the list emptied, so the card shows again at full opacity.
  const hasRows = staying.length > 0;
  useEffect(() => {
    if (hasRows) closing.card.set(1);
  }, [hasRows, closing]);
  // On Android the card fades as one layer, only while the last row's removal fades it.
  const fading = staying.length === 0 && rows.length > 0;

  const onScroll = useAnimatedScrollHandler({
    onBeginDrag: (event) => {
      // The screen opens at its top, so the first drag starts from the offset at rest.
      const scroll = closing.scroll.get();
      if (scroll.top === null) closing.scroll.set({ ...scroll, top: event.contentOffset.y });
    },
    onEndDrag: (event) => scheduleOnRN(reportOffset, event.contentOffset.y),
    onMomentumEnd: (event) => scheduleOnRN(reportOffset, event.contentOffset.y),
    onScroll: (event) => {
      const now = performance.now();
      if (now - lastReport.get() >= 150) {
        lastReport.set(now);
        scheduleOnRN(reportOffset, event.contentOffset.y);
      }
      closing.scroll.set({
        offset: event.contentOffset.y,
        viewport: event.layoutMeasurement.height,
        insetTop: event.contentInset?.top ?? 0,
        top: closing.scroll.get().top,
        insetBottom: event.contentInset?.bottom ?? 0,
        content: event.contentSize.height,
      });
      settle(closing);
    },
  });
  // The space kept below the card goes once the screen is out of view, or a refresh starts at the
  // list's top, where its end is out of view too.
  useEffect(() => {
    if (!focused || refreshing) scheduleOnUI(resetSpacer, closing);
  }, [focused, refreshing, closing]);
  const onContentSizeChange = (width: number, height: number) => {
    viewport.schedule();
    scheduleOnUI(setContent, closing, height);
    collapse.onContentSizeChange(width, height);
  };
  const spacerStyle = useAnimatedStyle(() => ({ height: currentSpacer(closing) }));
  const cardStyle = useAnimatedStyle(() => ({ opacity: closing.card.get() }));

  const refreshControl = onRefresh ? (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      progressViewOffset={top}
      tintColor={theme.colors.textSecondary}
      colors={[theme.colors.accent]}
      progressBackgroundColor={theme.colors.surfaceElevated}
    />
  ) : undefined;

  const showsCard = assets === undefined || rows.length > 0;
  return (
    <ViewportContext value={viewport}>
      <ViewportQuotes viewport={viewport} focused={focused} />
      <ClosingContext value={closing}>
        <SkeletonProvider state={phase === 'fading' ? 'frozen' : shimmer} showing={returns}>
          <SkeletonFadeContext value={fade}>
            <SwipeGroup>
              <Animated.ScrollView
                ref={attach}
                contentInsetAdjustmentBehavior="automatic"
                style={styles.list}
                contentContainerStyle={styles.content(top, capsule + collapse.room)}
                scrollIndicatorInsets={{ bottom: capsule }}
                onScroll={onScroll}
                onContentSizeChange={onContentSizeChange}
                scrollEventThrottle={16}
                onLayout={onLayout}
                refreshControl={refreshableError ? undefined : refreshControl}
              >
                {measure}
                {showsCard ? (
                  <Animated.View
                    style={cardStyle}
                    needsOffscreenAlphaCompositing={Platform.OS === 'android' && fading}
                  >
                    {header}
                    <View style={styles.card}>
                      {assets === undefined
                        ? Array.from({ length: placeholders }, (_, index) => (
                            <RowCell
                              key={`placeholder-${index}`}
                              position={{ first: index === 0, last: false, inCard: true }}
                            >
                              <PlaceholderRow
                                index={index}
                                layout={layout}
                                templates={templates}
                                loadingLabel={t('loading')}
                                fadeIn={returns > 0}
                              />
                            </RowCell>
                          ))
                        : rows.map((asset, index) => (
                            <Collapse
                              key={asset.id}
                              leaving={leaving.has(asset.id)}
                              // No other row stays, so this one's removal fades the card.
                              alone={rows.every(
                                (other) => other.id === asset.id || going(other.id),
                              )}
                              onClosed={() => onClosed(asset.id)}
                            >
                              <StockRow
                                asset={asset}
                                position={{
                                  first: index === 0 || asset.id === firstStaying,
                                  last: false,
                                  inCard: true,
                                }}
                                layout={layout}
                                variant="remove"
                                onLeave={() => onLeave(asset.id)}
                                exit={leaving.get(asset.id) === 'exiting'}
                                swipeTestID={`swipe-${asset.id}`}
                              />
                            </Collapse>
                          ))}
                    </View>
                  </Animated.View>
                ) : null}
                <Animated.View style={spacerStyle} />
              </Animated.ScrollView>
              {emptyView ? (
                <WatchlistState
                  inTab={inTab}
                  appBar={appBar}
                  capsule={capsule}
                  refreshControl={refreshableError ? refreshControl : undefined}
                >
                  {emptyView}
                </WatchlistState>
              ) : null}
            </SwipeGroup>
          </SkeletonFadeContext>
        </SkeletonProvider>
      </ClosingContext>
    </ViewportContext>
  );
}

// The row scroll view stays under the native title throughout the last row's exit. The empty
// state has its own viewport between the bars, which can scroll when its text outgrows it.
function WatchlistState({
  inTab,
  appBar,
  capsule,
  refreshControl,
  children,
}: {
  inTab: boolean;
  appBar: ListAppBar | undefined;
  capsule: number;
  refreshControl?: ReactElement;
  children: ReactElement;
}) {
  const { height } = useWindowDimensions();
  const clearance = useTabBarClearance();
  // An Android tab can briefly fill the window before it receives its bottom inset.
  const maxHeight = inTab && Platform.OS === 'android' ? height - clearance : undefined;
  return (
    <SafeAreaView
      style={styles.stateFrame(maxHeight)}
      edges={inTab && Platform.OS === 'ios' ? { top: true, bottom: true } : undefined}
    >
      <ScrollView
        ref={appBar?.scrollRef}
        alwaysBounceVertical={Boolean(refreshControl)}
        refreshControl={refreshControl}
        contentInsetAdjustmentBehavior="never"
        style={styles.stateScroll}
        contentContainerStyle={styles.stateContent(appBar?.heights.expanded ?? 0, capsule)}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

// Under the iOS large title, the list keeps its title upright in right-to-left layouts.
const styles = StyleSheet.create((theme) => ({
  list: { flex: 1, backgroundColor: theme.colors.bg, ...largeTitleScroll.scroll },
  content: (top: number, bottom: number) => ({
    paddingTop: top,
    paddingBottom: theme.space[4] + bottom,
    ...largeTitleScroll.content,
  }),
  stateFrame: (maxHeight: number | undefined) => ({ ...StyleSheet.absoluteFillObject, maxHeight }),
  stateScroll: { flex: 1 },
  stateContent: (top: number, capsule: number) => ({
    flexGrow: 1,
    paddingTop: top,
    paddingBottom: capsule,
  }),
  card: {
    marginHorizontal: theme.space[4],
    borderRadius: theme.radius.card,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
  },
}));
