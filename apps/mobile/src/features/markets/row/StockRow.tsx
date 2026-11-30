// One row of a stock list, recycled by Legend List: each cell draws its slice of the grouped card,
// and each part reads only what it shows, as plan 006, Decision 2, describes. The list measures the
// shared layout once and gives it to every row. While the list fades in from its placeholders,
// each row draws one over itself, as Decision 13 describes.
import { use } from 'react';
import { View } from 'react-native';

import type { ListedAsset } from '@/core/api';
import { WatchSwipe } from '@/features/watchlist';
import { AssetLogo } from '@/ui/logo';

import { SkeletonFadeContext, SkeletonOverlay } from '../skeleton/SkeletonRow';
import { Sparkline } from '../sparkline/Sparkline';
import { Identity } from './Identity';
import { COLUMN_GAP, type RowLayout } from './layout';
import { PriceColumn } from './PriceColumn';
import { RowA11y } from './RowA11y';
import { RowCell, RowContent, sparklineGapStyle, type RowPosition } from './RowFrame';

export type { RowPosition } from './RowFrame';

export function StockRow({
  asset,
  position,
  layout,
  variant = 'return',
  onLeave,
  onExited,
  exit,
  swipeTestID,
}: {
  asset: ListedAsset;
  position: RowPosition;
  /** The list's shared layout, once measured. */
  layout?: RowLayout;
  /** The swipe's variant: Stocks' rows return home; the Watchlist's rows slide out. */
  variant?: 'return' | 'remove';
  /** Called as a swipe removes the stock, before the store changes. */
  onLeave?: () => void;
  /** The `remove` variant's end, once the row has slid out. */
  onExited?: () => void;
  /** Slides the row out with no swipe, as a removal from the menu or a screen reader does. */
  exit?: boolean;
  /** For tests: names the row's swipe gesture. */
  swipeTestID?: string;
}) {
  const fade = use(SkeletonFadeContext);
  const textScale = layout?.textScale ?? 1;
  const sparkline = layout?.sparkline ?? { visible: true, gapAfter: COLUMN_GAP };
  return (
    <RowCell
      assetId={asset.id}
      position={position}
      onLayout={fade?.active ? fade.onRowLayout : undefined}
    >
      <WatchSwipe
        id={asset.id}
        variant={variant}
        onLeave={onLeave}
        onExited={onExited}
        exit={exit}
        testID={swipeTestID}
      >
        <RowA11y
          id={asset.id}
          name={asset.name}
          symbol={asset.symbol}
          precision={asset.precision}
          logoUrl={asset.logoUrl}
        >
          <RowContent first={position.first} textScale={textScale}>
            <AssetLogo
              id={asset.id}
              symbol={asset.symbol}
              logoUrl={asset.logoUrl}
              scale={textScale}
            />
            <Identity id={asset.id} symbol={asset.symbol} name={asset.name} />
            {sparkline.visible ? (
              <View style={sparklineGapStyle(sparkline.gapAfter)}>
                <Sparkline id={asset.id} series={asset.sparkline} />
              </View>
            ) : null}
            <PriceColumn id={asset.id} precision={asset.precision} width={layout?.priceWidth} />
          </RowContent>
        </RowA11y>
      </WatchSwipe>
      <SkeletonOverlay first={position.first} layout={layout} />
    </RowCell>
  );
}
