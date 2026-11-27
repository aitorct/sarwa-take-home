// The row's live price over its 24-hour change, updating in place on every tick with no tint,
// as plan 002, Decision 9, decides. Tabular figures keep the digits still.
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { getDeviceSettings } from '@/core/i18n';
import { useLiveQuote } from '@/core/realtime';
import { formatPrice, type Tone } from '@/lib/format';

import { useDayPercent } from './dayChange';

const ARROWS: Record<Tone, string> = { up: '▲ ', down: '▼ ', neutral: '' };

export function PriceColumn({ id, precision }: { id: string; precision: number }) {
  const headline = useLiveQuote(id);
  const percent = useDayPercent(id);
  if (!headline || !percent) return <View style={styles.column} />;

  const price = formatPrice(headline.price, {
    locale: getDeviceSettings().formattingLocale,
    precision,
  });
  return (
    <View style={styles.column}>
      <Text style={styles.price} numberOfLines={1}>
        {price}
      </Text>
      <Text style={styles.change(percent.tone)} numberOfLines={1}>
        {ARROWS[percent.tone]}
        {percent.text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  column: { alignItems: 'flex-end', gap: theme.space[1] },
  price: { ...theme.typography.priceRow, color: theme.colors.textPrimary },
  change: (tone: Tone) => ({ ...theme.typography.changeRow, color: theme.colors[tone] }),
}));
