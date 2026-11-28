// The frame every row of the list shares, real or placeholder: the cell's slice of the grouped
// card, and the row's line of columns with its separator. Skeleton rows draw inside the same frame,
// so they match real rows at every text size, as plan 006, Decision 13, asks.
import type { ReactNode } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { COLUMN_GAP, MONOGRAM_SIZE } from './layout';

export type RowPosition = { first: boolean; last: boolean };

/** The cell's slice of the card: rounded only at the card's ends, clipping what it holds. */
export function RowCell({
  position,
  onLayout,
  children,
}: {
  position: RowPosition;
  onLayout?: (event: LayoutChangeEvent) => void;
  children: ReactNode;
}) {
  return (
    <View style={styles.cell(position.first, position.last)} onLayout={onLayout}>
      {children}
    </View>
  );
}

/** The row's line of columns, with a separator at its top in every row but the first. */
export function RowContent({
  first,
  textScale,
  children,
}: {
  first: boolean;
  textScale: number;
  children: ReactNode;
}) {
  return (
    <View style={styles.row}>
      {first ? null : <View style={styles.separator(textScale)} />}
      {children}
    </View>
  );
}

/** The space after the sparkline: the row's gap gives 12 points, and wider rows add the rest. */
export function sparklineGapStyle(gapAfter: number) {
  return { marginEnd: gapAfter - COLUMN_GAP };
}

const styles = StyleSheet.create((theme) => ({
  // Clips the swipe's action, the row and the ripple.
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
  // A hairline from the text column to the card's end, moving with the row when it swipes.
  separator: (textScale: number) => ({
    position: 'absolute',
    top: 0,
    start: theme.space[4] + MONOGRAM_SIZE * textScale + COLUMN_GAP,
    end: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.colors.separator,
  }),
}));
