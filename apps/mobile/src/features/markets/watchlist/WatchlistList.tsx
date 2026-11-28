// The Watchlist's list, as record 0012 decides: every row in one card inside a scroll view, with no
// virtualization, so a leaving row's slot can close on the UI thread and the rows below and the
// card's edge move in the same layout pass. Watched stocks stay subscribed for the session, so the
// list tracks no visible rows. The rows' shared layout is measured from the whole market, as
// Stocks measures it, so a leaving row never changes it (plan 008, Decision 4).
//
// A spacer after the card holds the content's height while slots close, so the scroll offset
// never moves (closing.ts). The card draws its own corners and clips its rows, so removing the
// first or the last row never changes a corner.
import { useEffect, type ReactElement } from 'react';
import { Platform, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle } from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import type { ListedAsset } from '@/core/api';
import { useCapsuleInset } from '@/core/status';
import { SwipeGroup } from '@/ui/gestures';

import { StockRow } from '../row/StockRow';
import { useRowLayout } from '../row/useRowLayout';
import { currentSpacer, settle, useClosing } from './closing';
import { ClosingContext, Collapse } from './Collapse';
import type { LeavingPhase } from './leaving';

export function WatchlistList({
  assets,
  market,
  leaving,
  header,
  onLeave,
  onClosed,
}: {
  /** The rows to show, leaving ones included. */
  assets: readonly ListedAsset[];
  /** Every stock in the market, which the rows' shared layout is measured from. */
  market: readonly ListedAsset[];
  leaving: ReadonlyMap<string, LeavingPhase>;
  header?: ReactElement;
  onLeave: (id: string) => void;
  onClosed: (id: string) => void;
}) {
  const { layout, measure } = useRowLayout(market);
  const capsule = useCapsuleInset();
  const closing = useClosing();
  const staying = assets.filter((asset) => !leaving.has(asset.id));
  // The first row that stays drops its separator as soon as the rows above it start leaving.
  const firstStaying = staying[0]?.id;
  // Rows can return after the list emptied, so the card shows again at full opacity.
  const hasRows = staying.length > 0;
  useEffect(() => {
    if (hasRows) closing.card.set(1);
  }, [hasRows, closing]);
  // On Android the card fades as one layer, only while the last row's removal fades it.
  const fading = staying.length === 0 && assets.length > 0;

  const onScroll = useAnimatedScrollHandler((event) => {
    closing.scroll.set({
      offset: event.contentOffset.y,
      viewport: event.layoutMeasurement.height,
      insetBottom: event.contentInset?.bottom ?? 0,
      content: event.contentSize.height,
    });
    settle(closing);
  });
  const spacerStyle = useAnimatedStyle(() => ({ height: currentSpacer(closing) }));
  const cardStyle = useAnimatedStyle(() => ({ opacity: closing.card.get() }));

  return (
    <ClosingContext value={closing}>
      <SwipeGroup>
        <Animated.ScrollView
          contentInsetAdjustmentBehavior="automatic"
          style={styles.list}
          contentContainerStyle={styles.content(capsule)}
          scrollIndicatorInsets={{ bottom: capsule }}
          onScroll={onScroll}
          scrollEventThrottle={16}
        >
          {measure}
          <Animated.View
            style={cardStyle}
            needsOffscreenAlphaCompositing={Platform.OS === 'android' && fading}
          >
            {header}
            <View style={styles.card}>
              {assets.map((asset, index) => (
                <Collapse
                  key={asset.id}
                  leaving={leaving.has(asset.id)}
                  alone={staying.length === 1 && staying[0]?.id === asset.id}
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
          <Animated.View style={spacerStyle} />
        </Animated.ScrollView>
      </SwipeGroup>
    </ClosingContext>
  );
}

const styles = StyleSheet.create((theme) => ({
  list: { flex: 1, backgroundColor: theme.colors.bg },
  content: (capsule: number) => ({ paddingBottom: theme.space[4] + capsule }),
  card: {
    marginHorizontal: theme.space[4],
    borderRadius: theme.radius.card,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
  },
}));
