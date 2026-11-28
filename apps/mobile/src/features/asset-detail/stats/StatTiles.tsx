// The 24-hour low and high, the market cap and the 24-hour volume, in a 2 × 2 grid of tiles, as
// plan 007, Decision 11, describes. They render from the list cache and live stats, so a stock
// opened from a row shows them on the first frame. Labels sit above values, as Spanish's longer
// labels need, and the grid becomes one column when fixed worst-case samples don't fit two, so
// every stock gets the same layout and a tick never flips it.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { getDeviceSettings } from '@/core/i18n';
import { useLiveStats } from '@/core/realtime';
import { formatCompactCurrency, formatCompactNumber, formatPrice } from '@/lib/format';

import { useDayRange } from './dayRange';

/** Tile text grows with the system's text size up to Android's largest scale. */
const TEXT_SCALE_CAP = 2;
/** The grid's outer margins, the gap between tiles and each tile's padding. */
const MARGIN = 16;
const GAP = 8;
const PADDING = 16;

export type StatTilesProps = {
  id: string;
  precision: number;
  /** Whole dollars, from the detail once it arrives, else the list. */
  marketCap: string;
};

type Tile = { key: string; label: string; value: string };

export function StatTiles({ id, precision, marketCap }: StatTilesProps) {
  const { t } = useTranslation(['asset-detail', 'common']);
  const locale = getDeviceSettings().formattingLocale;
  const range = useDayRange(id);
  const stats = useLiveStats(id);
  const oneColumn = useOneColumn();

  const price = (value: string | undefined) =>
    value === undefined ? '—' : formatPrice(value, { locale, precision });
  const tiles: Tile[] = [
    { key: 'low', label: t('tiles.low'), value: price(range?.low) },
    { key: 'high', label: t('tiles.high'), value: price(range?.high) },
    {
      key: 'marketCap',
      label: t('tiles.marketCap'),
      value: formatCompactCurrency(marketCap, { locale }),
    },
    {
      key: 'volume',
      label: t('tiles.volume'),
      value: stats ? formatCompactNumber(stats.volume24h, { locale }) : '—',
    },
  ];

  return (
    <View style={oneColumn.value ? styles.column : styles.grid}>
      {tiles.map((tile) => (
        <View
          key={tile.key}
          style={oneColumn.value ? styles.tile : [styles.tile, styles.half]}
          accessible
          // A value still on its way reads "Loading" rather than the dash.
          accessibilityLabel={t('tiles.spoken', {
            label: tile.label,
            value: tile.value === '—' ? t('common:loading') : tile.value,
          })}
        >
          <Text style={styles.label} maxFontSizeMultiplier={TEXT_SCALE_CAP}>
            {tile.label}
          </Text>
          <Text style={styles.value} maxFontSizeMultiplier={TEXT_SCALE_CAP}>
            {tile.value}
          </Text>
        </View>
      ))}
      {oneColumn.measure}
    </View>
  );
}

/** The widest sample measured for each language, text size and width, for the app's session. */
const widestSamples = new Map<string, number>();

function rememberWidest(key: string, width: number): number {
  const widest = Math.max(widestSamples.get(key) ?? 0, width);
  widestSamples.set(key, widest);
  return widest;
}

/**
 * Whether the tiles take one column: when the widest label or value the language can show doesn't
 * fit a tile's inner width at two per row, measured once per language and text size and kept for
 * the session, so a screen opened later lays its tiles out on its first frame.
 */
function useOneColumn(): { value: boolean; measure: React.ReactNode } {
  const { t } = useTranslation('asset-detail');
  const { width, fontScale } = useWindowDimensions();
  const locale = getDeviceSettings().formattingLocale;
  const key = `${locale}|${fontScale}|${width}`;
  const [measured, setMeasured] = useState<{ key: string; widest: number }>(() => ({
    key,
    widest: widestSamples.get(key) ?? 0,
  }));
  const inner = (width - MARGIN * 2 - GAP) / 2 - PADDING * 2;
  const widest = measured.key === key ? measured.widest : (widestSamples.get(key) ?? 0);

  const samples = [
    { style: styles.value, text: formatCompactCurrency('888880000000', { locale }) },
    { style: styles.value, text: formatPrice('8888.88', { locale, precision: 2 }) },
    ...(['low', 'high', 'marketCap', 'volume'] as const).map((key) => ({
      style: styles.label,
      text: t(`tiles.${key}`),
    })),
  ];
  const onLayout = (event: LayoutChangeEvent) => {
    const widest = rememberWidest(key, event.nativeEvent.layout.width);
    setMeasured({ key, widest });
  };
  const measure = (
    <View
      style={styles.measure}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {samples.map((sample) => (
        <Text
          key={sample.text}
          style={sample.style}
          onLayout={onLayout}
          maxFontSizeMultiplier={TEXT_SCALE_CAP}
          numberOfLines={1}
        >
          {sample.text}
        </Text>
      ))}
    </View>
  );
  return { value: widest > inner, measure };
}

const styles = StyleSheet.create((theme) => ({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    paddingHorizontal: MARGIN,
  },
  tile: {
    padding: PADDING,
    paddingVertical: 12,
    gap: 2,
    borderRadius: theme.radius.tile,
    borderCurve: 'continuous',
    backgroundColor: theme.colors.surface,
  },
  half: { flexBasis: '45%', flexGrow: 1 },
  column: { gap: GAP, paddingHorizontal: MARGIN },
  label: { ...theme.typography.caption, color: theme.colors.textSecondary },
  value: { ...theme.typography.tileValue, color: theme.colors.textPrimary },
  measure: { position: 'absolute', opacity: 0, start: 0, top: 0, alignItems: 'flex-start' },
}));
