// The sparkline in its states: up, down, unchanged, a single point and a flat line, stale through
// the prices section's drop, and a replaced series to show the cross-fade.
import type { SampledSeries } from '@markets/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { Sparkline } from '@/features/markets';

import { replacedSeries, SPARKLINE_SAMPLES } from '../galleryMarket';
import { Controls, Section, StateButton } from '../parts';

const KEYS = ['up', 'down', 'neutral', 'single', 'flat'] as const;

export function SparklineSection() {
  const { t } = useTranslation('gallery');
  const [replaced, setReplaced] = useState<{ series: SampledSeries; seed: number }>();
  const replace = () => {
    const seed = (replaced?.seed ?? 29) + 7;
    const series = SPARKLINE_SAMPLES.up.asset.sparkline;
    setReplaced({ seed, series: { ...series, points: replacedSeries(seed) } });
  };
  return (
    <Section title={t('sparkline.title')}>
      <View style={styles.grid}>
        {KEYS.map((key) => {
          const { asset } = SPARKLINE_SAMPLES[key];
          const series = key === 'up' && replaced ? replaced.series : asset.sparkline;
          return (
            <View key={key} style={styles.cell}>
              <Sparkline id={asset.id} series={series} />
              <Text style={styles.label}>{t(`sparkline.${key}`)}</Text>
            </View>
          );
        })}
      </View>
      <Controls>
        <StateButton label={t('sparkline.replace')} onPress={replace} />
      </Controls>
    </Section>
  );
}

const styles = StyleSheet.create((theme) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[4] },
  cell: {
    gap: theme.space[1],
    padding: theme.space[3],
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.surface,
  },
  label: { ...theme.typography.caption, color: theme.colors.textSecondary },
}));
