// The row's identity: the symbol with the watched star 4 points after it, over the name, which
// truncates on one line. The symbol never truncates; the list hides sparklines first.
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { WatchedStar } from '@/features/watchlist';

import { MARK_GAP, ROW_TEXT_SCALE_CAP } from './layout';

export function Identity({ id, symbol, name }: { id: string; symbol: string; name: string }) {
  return (
    <View style={styles.identity}>
      <View style={styles.symbolLine}>
        <Text style={styles.symbol} numberOfLines={1} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}>
          {symbol}
        </Text>
        <WatchedStar id={id} maxScale={ROW_TEXT_SCALE_CAP} />
      </View>
      <Text style={styles.name} numberOfLines={1} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}>
        {name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  identity: { flex: 1, minWidth: 0 },
  symbolLine: { flexDirection: 'row', alignItems: 'center', gap: MARK_GAP },
  // The symbol keeps its whole width; the line gives way only after it.
  symbol: { ...theme.typography.rowSymbol, color: theme.colors.textPrimary, flexShrink: 0 },
  name: { ...theme.typography.rowName, color: theme.colors.textSecondary },
}));
