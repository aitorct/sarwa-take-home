// One row of a stock list, recycled by Legend List: each cell draws its slice of the grouped card,
// and each part reads only what it shows, as plan 006, Decision 2, describes. The list measures the
// shared layout once and gives it to every row.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import type { ListedAsset } from '@/core/api';
import { SwipeRow } from '@/ui/gestures';

import { Sparkline } from '../sparkline/Sparkline';
import { Identity } from './Identity';
import { COLUMN_GAP, MONOGRAM_SIZE, type RowLayout } from './layout';
import { Monogram } from './Monogram';
import { PriceColumn } from './PriceColumn';
import { RowA11y } from './RowA11y';

export type RowPosition = { first: boolean; last: boolean };

export function StockRow({
  asset,
  position,
  layout,
  action,
}: {
  asset: ListedAsset;
  position: RowPosition;
  /** The list's shared layout, once measured. */
  layout?: RowLayout;
  /** What the swipe reveals. */
  action?: ReactNode;
}) {
  const textScale = layout?.textScale ?? 1;
  const sparkline = layout?.sparkline ?? { visible: true, gapAfter: COLUMN_GAP };
  return (
    <View style={styles.cell(position.first, position.last)}>
      <SwipeRow resetKey={asset.id} action={action}>
        <RowA11y id={asset.id} name={asset.name} symbol={asset.symbol} precision={asset.precision}>
          <View style={styles.row}>
            {position.first ? null : <View style={styles.separator(textScale)} />}
            <Monogram id={asset.id} symbol={asset.symbol} scale={textScale} />
            <Identity id={asset.id} symbol={asset.symbol} name={asset.name} />
            {sparkline.visible ? (
              <View style={styles.sparkline(sparkline.gapAfter)}>
                <Sparkline id={asset.id} series={asset.sparkline} />
              </View>
            ) : null}
            <PriceColumn id={asset.id} precision={asset.precision} width={layout?.priceWidth} />
          </View>
        </RowA11y>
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
    gap: COLUMN_GAP,
    minHeight: theme.size.rowMinHeight,
    paddingHorizontal: theme.space[4],
    paddingVertical: theme.space[3],
  },
  // A hairline at the top of every row but the first, from the text column to the card's end,
  // moving with the row when it swipes.
  separator: (textScale: number) => ({
    position: 'absolute',
    top: 0,
    start: theme.space[4] + MONOGRAM_SIZE * textScale + COLUMN_GAP,
    end: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.colors.separator,
  }),
  // The row's gap already gives 12 points; wider rows add the rest after the sparkline.
  sparkline: (gapAfter: number) => ({ marginEnd: gapAfter - COLUMN_GAP }),
}));
