// The Biggest moves card without the list, for the gallery: the card on the shared row layout, at
// the device's width or a narrower window's, so each tile layout can be checked without switching
// devices. While its stocks load, it shows its placeholder on a running shimmer.
import { View } from 'react-native';

import type { ListedAsset } from '@/core/api';
import { SkeletonProvider } from '@/ui/skeleton';

import { RowMenuProvider } from '../menu/RowMenuProvider';
import { useRowLayout } from '../row/useRowLayout';
import { BiggestMoves } from './BiggestMoves';
import type { TileFade } from './MoveTile';

export function MovesPreview({
  assets,
  loading = false,
  windowWidth,
  holdMs,
  fade,
}: {
  assets: readonly ListedAsset[];
  /** Shows the card's placeholder, as while the list loads. */
  loading?: boolean;
  /** The window's width, as on a narrower device; the device's own when left out. */
  windowWidth?: number;
  holdMs?: number;
  fade?: TileFade;
}) {
  const { layout, measure } = useRowLayout(assets, windowWidth);
  return (
    <View style={windowWidth === undefined ? undefined : { width: windowWidth }}>
      {measure}
      <SkeletonProvider state="running">
        <RowMenuProvider>
          <BiggestMoves
            assets={loading ? undefined : assets}
            layout={layout}
            holdMs={holdMs}
            fade={fade}
          />
        </RowMenuProvider>
      </SkeletonProvider>
    </View>
  );
}
