// The row's live price over its 24-hour change, updating in place on every tick with no tint, as
// plan 002, Decision 9, decides. Tabular figures keep the digits still, and every row of a list
// shares one column width, so prices align. While prices are stale, the price takes the stale tone
// and a clock marks it, so color isn't the only signal; the column widens for it in every row.
import { Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { getDeviceSettings } from '@/core/i18n';
import { useLiveQuote } from '@/core/realtime';
import { useStale } from '@/core/status';
import { formatPrice } from '@/lib/format';
import { Icon } from '@/ui/icons';

import { ChangeLabel } from './ChangeLabel';
import { CLOCK_SIZE, MARK_GAP, ROW_TEXT_SCALE_CAP } from './layout';

export function PriceColumn({
  id,
  precision,
  width,
}: {
  id: string;
  precision: number;
  /** The list's shared column widths, live and stale, once measured. */
  width?: { live: number; stale: number };
}) {
  const headline = useLiveQuote(id);
  const stale = useStale(id);
  const { theme } = useUnistyles();
  const columnWidth = stale ? width?.stale : width?.live;
  if (!headline) return <View style={styles.column(columnWidth)} />;

  const price = formatPrice(headline.price, {
    locale: getDeviceSettings().formattingLocale,
    precision,
  });
  return (
    <View style={styles.column(columnWidth)}>
      <View style={styles.priceLine}>
        {stale ? (
          <Icon
            name="stale"
            size={CLOCK_SIZE}
            color={theme.colors.stale}
            maxScale={ROW_TEXT_SCALE_CAP}
            testID="stale-mark"
          />
        ) : null}
        <Text
          style={styles.price(stale)}
          numberOfLines={1}
          maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}
        >
          {price}
        </Text>
      </View>
      <ChangeLabel id={id} />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  column: (width: number | undefined) => ({
    alignItems: 'flex-end',
    gap: theme.space[1],
    width,
  }),
  priceLine: { flexDirection: 'row', alignItems: 'center', gap: MARK_GAP },
  price: (stale: boolean) => ({
    ...theme.typography.priceRow,
    color: stale ? theme.colors.stale : theme.colors.textPrimary,
  }),
}));
