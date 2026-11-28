// The stock row in its states: up, down, unchanged, watched, a placeholder after them, and a
// right-to-left row, at the device's width or a narrower card's, to check the sparkline-hiding
// rule and the largest text without switching devices. Pressed is reached by pressing a row.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { StockRowsPreview } from '@/features/markets';
import { toggleWatched, useIsWatched } from '@/features/watchlist';
import { LayoutDirectionProvider } from '@/ui/direction';

import { ROW_SAMPLES } from '../galleryMarket';
import { Controls, Note, Section, StateButton } from '../parts';

/** Card widths to check: a 375-point iPhone's card, and two narrower ones. */
const WIDTHS = [343, 311, 296] as const;

const ROWS = [ROW_SAMPLES.up, ROW_SAMPLES.down, ROW_SAMPLES.neutral, ROW_SAMPLES.watched].map(
  (item) => item.asset,
);

export function StockRowSection() {
  const { t } = useTranslation('gallery');
  const [width, setWidth] = useState<number>();
  const watchedId = ROW_SAMPLES.watched.asset.id;
  const watched = useIsWatched(watchedId);
  const value = width === undefined ? t('stockRow.device') : t('stockRow.points', { value: width });
  return (
    <Section title={t('stockRow.title')}>
      <Note>{t('stockRow.note')}</Note>
      <Controls>
        <StateButton
          label={t(watched ? 'stockRow.unwatch' : 'stockRow.watch', { symbol: watchedId })}
          onPress={() => toggleWatched(watchedId)}
        />
      </Controls>
      <Note>{t('stockRow.width', { value })}</Note>
      <Controls>
        <StateButton label={t('stockRow.device')} onPress={() => setWidth(undefined)} />
        {WIDTHS.map((option) => (
          <StateButton
            key={option}
            label={t('stockRow.points', { value: option })}
            onPress={() => setWidth(option)}
          />
        ))}
      </Controls>
      {/* The rows bring their own card margins, so they span the gallery's padding. */}
      <View style={styles.bleed}>
        <StockRowsPreview assets={ROWS} cardWidth={width} skeleton="running" />
      </View>
      <Note>{t('stockRow.rtl')}</Note>
      <View style={[styles.bleed, styles.rtl]}>
        <LayoutDirectionProvider direction="rtl">
          <StockRowsPreview assets={[ROW_SAMPLES.rtl.asset]} cardWidth={width} />
        </LayoutDirectionProvider>
      </View>
    </Section>
  );
}

const styles = StyleSheet.create((theme) => ({
  bleed: { marginHorizontal: -theme.space[4] },
  rtl: { direction: 'rtl' },
}));
