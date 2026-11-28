// The detail screen's skeleton, for a cold link with nothing cached, matching the skeleton card:
// the identity line, the price and the change, the chart's still line, the selector, the four
// tiles and About. Blocks take the content's capped text sizes, so the fade into content lands
// without a jump at large text. The band sweeps once loading has lasted 300 ms while the request
// runs, and holds still while the capsule shows a problem (plan 007, Decision 15).
import { useTranslation } from 'react-i18next';
import { Platform, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useStale } from '@/core/status';
import { SkeletonBlock, SkeletonProvider } from '@/ui/skeleton';

import { ChartPlaceholder } from '../chart/ChartPlaceholder';
import { PRICE_TEXT_SCALE_CAP } from '../header/PriceHeader';

const SELECTOR_HEIGHT = Platform.select({ ios: 32, default: 40 });

function scaled(size: number, fontScale: number, cap: number) {
  return size * Math.min(Math.max(fontScale, 1), cap);
}

export function DetailSkeleton({ fetching }: { fetching: boolean }) {
  const { t } = useTranslation('common');
  const stale = useStale();
  const { fontScale } = useWindowDimensions();
  return (
    <SkeletonProvider state={fetching && !stale ? 'running' : 'stopped'}>
      <View style={styles.screen} accessible accessibilityLabel={t('loading')}>
        <View style={styles.header}>
          <SkeletonBlock width={180} height={scaled(14, fontScale, 2)} radius={7} />
          <SkeletonBlock
            width={200}
            height={scaled(44, fontScale, PRICE_TEXT_SCALE_CAP)}
            radius={10}
          />
          <SkeletonBlock width={220} height={scaled(18, fontScale, 2)} radius={9} />
        </View>
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <ChartPlaceholder error={false} onRetry={() => undefined} />
        </View>
        <View style={styles.inset}>
          <SkeletonBlock width="100%" height={SELECTOR_HEIGHT} radius={999} />
        </View>
        <View style={styles.tiles}>
          {[0, 1, 2, 3].map((tile) => (
            <View key={tile} style={styles.tile}>
              <SkeletonBlock width="100%" height={scaled(64, fontScale, 2)} radius={14} />
            </View>
          ))}
        </View>
      </View>
    </SkeletonProvider>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 24 },
  header: { paddingHorizontal: 16, gap: 8, alignItems: 'flex-start' },
  inset: { paddingHorizontal: 16, marginTop: -16 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16 },
  tile: { flexBasis: '45%', flexGrow: 1 },
});
