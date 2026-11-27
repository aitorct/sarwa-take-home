// One row of a stock list, recycled by Legend List: each cell draws its slice of the grouped card,
// and each part reads only what it shows, as plan 006, Decision 2, describes.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import type { ListedAsset } from '@/core/api';
import { WatchedStar } from '@/features/watchlist';
import { SwipeRow } from '@/ui/gestures';

import { Sparkline } from '../sparkline/Sparkline';
import { Monogram, MONOGRAM_SIZE } from './Monogram';
import { PriceColumn } from './PriceColumn';
import { RowPress } from './RowPress';

export type RowPosition = { first: boolean; last: boolean };

export function StockRow({
  asset,
  position,
  action,
}: {
  asset: ListedAsset;
  position: RowPosition;
  /** What the swipe reveals. */
  action?: ReactNode;
}) {
  return (
    <View style={styles.cell(position.first, position.last)}>
      <SwipeRow resetKey={asset.id} action={action}>
        <RowPress id={asset.id}>
          <View style={styles.row}>
            {position.first ? null : <View style={styles.separator} />}
            <Monogram id={asset.id} symbol={asset.symbol} />
            <View style={styles.identity}>
              <View style={styles.symbolLine}>
                <Text style={styles.symbol} numberOfLines={1}>
                  {asset.symbol}
                </Text>
                <WatchedStar id={asset.id} />
              </View>
              <Text style={styles.name} numberOfLines={1}>
                {asset.name}
              </Text>
            </View>
            <Sparkline id={asset.id} series={asset.sparkline} />
            <PriceColumn id={asset.id} precision={asset.precision} />
          </View>
        </RowPress>
      </SwipeRow>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // The cell's slice of the card: rounded only at the card's ends, and clipping the swipe's
  // action, the row and the ripple.
  cell: (first: boolean, last: boolean) => ({
    marginHorizontal: theme.space[4],
    borderTopStartRadius: first ? theme.radius.card : 0,
    borderTopEndRadius: first ? theme.radius.card : 0,
    borderBottomStartRadius: last ? theme.radius.card : 0,
    borderBottomEndRadius: last ? theme.radius.card : 0,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
  }),
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    minHeight: theme.size.rowMinHeight,
    paddingHorizontal: theme.space[4],
    paddingVertical: theme.space[3],
    // Opaque, so the swipe's action shows only where the row has moved away.
    backgroundColor: theme.colors.surface,
  },
  // A hairline at the top of every row but the first, from the text column to the card's end,
  // moving with the row when it swipes.
  separator: {
    position: 'absolute',
    top: 0,
    start: theme.space[4] + MONOGRAM_SIZE + theme.space[3],
    end: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.colors.separator,
  },
  identity: { flex: 1, minWidth: 0 },
  symbolLine: { flexDirection: 'row', alignItems: 'center', gap: theme.space[1] },
  symbol: { ...theme.typography.rowSymbol, color: theme.colors.textPrimary },
  name: { ...theme.typography.rowName, color: theme.colors.textSecondary },
}));
