// Stocks: every stock in market-cap order, with live prices, as docs/design/ux-foundations.md,
// section 2, describes. The list is the screen's first scroll view, so the iOS large title
// collapses with it.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useAssetList } from '@/core/api';
import { useReconnectNow } from '@/core/realtime';

import { StockList } from './StockList';

export function StocksScreen() {
  const { t } = useTranslation('markets');
  const list = useAssetList();
  const reconnectNow = useReconnectNow();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    reconnectNow();
    list.refetch().finally(() => setRefreshing(false));
  };

  return (
    <StockList
      assets={list.data ?? []}
      header={<Text style={styles.caption}>{t('caption')}</Text>}
      refreshing={refreshing}
      onRefresh={onRefresh}
    />
  );
}

const styles = StyleSheet.create((theme) => ({
  caption: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    paddingHorizontal: theme.space[4],
    paddingBottom: theme.space[3],
  },
}));
