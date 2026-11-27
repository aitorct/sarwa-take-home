// A list of stocks on Legend List v3, as record 0001 decides: recycled rows that read their own
// prices, so a tick never re-renders the list. The list holds the rows Legend List reports as
// visible while its screen is focused, as plan 006, Decision 3, decides.
import { LegendList, type ViewToken } from '@legendapp/list/react-native';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { RefreshControl } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { ListedAsset } from '@/core/api';
import { useQuoteSubscription } from '@/core/realtime';

import { StockRow } from './row/StockRow';

// The stream batches subscription changes over the same window, so committing the visible ids
// more often than this would only re-render the list during a fling.
const VISIBLE_COMMIT_MS = 250;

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

  return (
    <LegendList
      data={assets as ListedAsset[]}
      keyExtractor={(asset) => asset.id}
      recycleItems
      renderItem={({ item, index }) => (
        <StockRow
          asset={item}
          position={{ first: index === 0, last: index === assets.length - 1 }}
        />
      )}
      onViewableItemsChanged={onViewableItemsChanged}
      ListHeaderComponent={header}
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
  );
}

const styles = StyleSheet.create((theme) => ({
  list: { flex: 1, backgroundColor: theme.colors.bg },
  content: { paddingBottom: theme.space[4] },
}));
