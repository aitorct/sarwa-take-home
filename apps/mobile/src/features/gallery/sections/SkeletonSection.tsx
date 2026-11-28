// A stock list loading, as Stocks shows it: placeholder rows whose band runs or holds still, then
// the fade into rows, and back to loading, where placeholders fade in.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { StockList } from '@/features/markets';

import { ROW_SAMPLES } from '../galleryMarket';
import { Controls, Section, StateButton } from '../parts';

const ASSETS = Object.values(ROW_SAMPLES).map((item) => item.asset);

export function SkeletonSection() {
  const { t } = useTranslation('gallery');
  const [loaded, setLoaded] = useState(false);
  const [running, setRunning] = useState(true);
  return (
    <Section title={t('skeleton.title')}>
      <Controls>
        <StateButton
          label={t(running ? 'skeleton.hold' : 'skeleton.run')}
          onPress={() => setRunning((value) => !value)}
        />
        <StateButton
          label={t(loaded ? 'skeleton.reset' : 'skeleton.load')}
          onPress={() => setLoaded((value) => !value)}
        />
      </Controls>
      <View style={styles.frame}>
        <StockList
          assets={loaded ? ASSETS : undefined}
          shimmer={running ? 'running' : 'stopped'}
          refreshing={false}
          onRefresh={() => {}}
        />
      </View>
    </Section>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Four rows' height, inside the gallery's padding, which the rows' own margins replace.
  frame: {
    height: theme.size.rowMinHeight * 4 + theme.space[4],
    marginHorizontal: -theme.space[4],
  },
}));
