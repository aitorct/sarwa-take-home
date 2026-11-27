// A list of stocks on Legend List v3, as record 0001 decides: recycled rows that read their own
// prices, so a tick never re-renders the list. The list holds the rows Legend List reports as
// visible while its screen is focused, as plan 006, Decision 3, decides.
import { LegendList, type ViewToken } from '@legendapp/list/react-native';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { RefreshControl, useWindowDimensions } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { ListedAsset } from '@/core/api';
import { getDeviceSettings } from '@/core/i18n';
import { useMaxPriceDigits, useQuoteSubscription } from '@/core/realtime';
import { formatPercent, formatPrice } from '@/lib/format';
import { SwipeGroup } from '@/ui/gestures';

import { rowLayout, type RowLayout, type RowMeasures } from './row/layout';
import { RowMeasure } from './row/RowMeasure';
import { ARROWS } from './row/ChangeLabel';
import { StockRow } from './row/StockRow';

// The stream batches subscription changes over the same window, so committing the visible ids
// more often than this would only re-render the list during a fling.
const VISIBLE_COMMIT_MS = 250;

/**
 * The layout every row shares: a price column fitting the widest price in the list with one digit
 * to spare, and whether sparklines fit beside names of at least eight characters. Measured in the
 * rows' own text styles at the current text size and locale; a price wider than the spare room
 * widens every row's column at once.
 */
function useRowLayout(assets: readonly ListedAsset[]) {
  const { width, fontScale } = useWindowDimensions();
  const digits = useMaxPriceDigits(assets.map((asset) => asset.id));
  const [measures, setMeasures] = useState<RowMeasures>();

  const locale = getDeviceSettings().formattingLocale;
  const precision = Math.max(2, ...assets.map((asset) => asset.precision));
  // Tabular figures make every digit as wide as an 8.
  const template = (integerDigits: number) =>
    formatPrice(`${'8'.repeat(integerDigits)}.${'8'.repeat(precision)}`, { locale, precision });
  const priceTemplate = template(Math.max(digits, 1));
  const spareTemplate = template(Math.max(digits, 1) + 1);
  const changeTemplate = `${ARROWS.down}${formatPercent('-0.8888', { locale }).text}`;
  const symbols = [...new Set(assets.map((asset) => asset.symbol))];

  const measure = (
    <RowMeasure
      price={priceTemplate}
      spare={spareTemplate}
      change={changeTemplate}
      symbols={symbols}
      onMeasure={setMeasures}
    />
  );
  const layout: RowLayout | undefined = measures
    ? rowLayout({ windowWidth: width, fontScale, measures })
    : undefined;
  return { layout, measure };
}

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

  const onViewableItemsChanged = ({
    viewableItems,
  }: {
    viewableItems: ViewToken<ListedAsset>[];
  }) => {
    pending.current = viewableItems.map((token) => token.item.id);
    if (!timer.current) flush();
  };

  return { visible, onViewableItemsChanged };
}

export function StockList({
  assets,
  header,
  refreshing,
  onRefresh,
}: {
  assets: readonly ListedAsset[];
  header?: ReactElement;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { theme } = useUnistyles();
  const isFocused = useIsFocused();
  const { visible, onViewableItemsChanged } = useVisibleIds();
  useQuoteSubscription(visible, isFocused);
  const { layout, measure } = useRowLayout(assets);

  return (
    // One swipe at a time across the list.
    <SwipeGroup>
      <LegendList
        data={assets as ListedAsset[]}
        keyExtractor={(asset) => asset.id}
        recycleItems
        renderItem={({ item, index }) => (
          <StockRow
            asset={item}
            position={{ first: index === 0, last: index === assets.length - 1 }}
            layout={layout}
          />
        )}
        // Rows re-render when the shared layout changes, as when the measures first arrive.
        extraData={layout}
        onViewableItemsChanged={onViewableItemsChanged}
        ListHeaderComponent={
          <>
            {header}
            {measure}
          </>
        }
        contentInsetAdjustmentBehavior="automatic"
        style={styles.list}
        contentContainerStyle={styles.content}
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
  );
}

const styles = StyleSheet.create((theme) => ({
  list: { flex: 1, backgroundColor: theme.colors.bg },
  content: { paddingBottom: theme.space[4] },
}));
