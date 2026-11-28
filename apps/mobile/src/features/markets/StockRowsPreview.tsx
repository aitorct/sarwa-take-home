// Rows as a stock list draws them, without the list, for the gallery: one card of rows sharing one
// measured layout, at the device's width or at a given card width, so the sparkline-hiding rule and
// the largest text can be checked without switching devices. It can end with a placeholder row.
import { View } from 'react-native';

import type { ListedAsset } from '@/core/api';
import { SkeletonProvider, type ShimmerState } from '@/ui/skeleton';

import { CARD_MARGIN } from './row/layout';
import { RowCell } from './row/RowFrame';
import { StockRow } from './row/StockRow';
import { useRowLayout } from './row/useRowLayout';
import { SkeletonRow } from './skeleton/SkeletonRow';

export function StockRowsPreview({
  assets,
  cardWidth,
  skeleton,
}: {
  assets: readonly ListedAsset[];
  /** The card's width, as on a narrower device; the device's own when left out. */
  cardWidth?: number;
  /** A placeholder row after the rows, its band running or holding still. */
  skeleton?: ShimmerState;
}) {
  const windowWidth = cardWidth === undefined ? undefined : cardWidth + CARD_MARGIN * 2;
  const { layout, templates, measure } = useRowLayout(assets, windowWidth);
  const count = assets.length + (skeleton ? 1 : 0);
  return (
    <View style={windowWidth === undefined ? undefined : { width: windowWidth }}>
      {measure}
      {assets.map((asset, index) => (
        <StockRow
          key={asset.id}
          asset={asset}
          position={{ first: index === 0, last: index === count - 1 }}
          layout={layout}
        />
      ))}
      {skeleton ? (
        <RowCell position={{ first: count === 1, last: true }}>
          <SkeletonProvider state={skeleton}>
            <SkeletonRow first={count === 1} layout={layout} templates={templates} />
          </SkeletonProvider>
        </RowCell>
      ) : null}
    </View>
  );
}
