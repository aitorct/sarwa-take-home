// The Watchlist's list, as record 0012 decides: every row in one card inside a scroll view, with no
// virtualization, so a leaving row's slot can close on the UI thread and the rows below and the
// card's edge move in the same layout pass. Watched stocks stay subscribed for the session, so the
// list tracks no visible rows. The rows' shared layout is measured from the whole market, as
// Stocks measures it, so a leaving row never changes it (plan 008, Decision 4).
import type { ReactElement } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import type { ListedAsset } from '@/core/api';
import { useCapsuleInset } from '@/core/status';
import { SwipeGroup } from '@/ui/gestures';

import { StockRow } from '../row/StockRow';
import { useRowLayout } from '../row/useRowLayout';
import { Collapse } from './Collapse';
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
  // The first row that stays drops its separator as soon as the rows above it start leaving.
  const firstStaying = assets.find((asset) => !leaving.has(asset.id))?.id;

  return (
    <SwipeGroup>
      <Animated.ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={styles.list}
        contentContainerStyle={styles.content(capsule)}
        scrollIndicatorInsets={{ bottom: capsule }}
      >
        {header}
        {measure}
        <View style={styles.card}>
          {assets.map((asset, index) => (
            <Collapse
              key={asset.id}
              leaving={leaving.has(asset.id)}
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
              />
            </Collapse>
          ))}
        </View>
      </Animated.ScrollView>
    </SwipeGroup>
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
