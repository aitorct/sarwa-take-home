// The detail screen's skeleton, for a cold link with nothing cached, matching the skeleton card:
// the identity line, the price and the change, the chart's still line, the selector, the four
// tiles and About's title and card. Each header line takes the content's line height at its capped text size, with its bar
// centered in it, so the content lands without a jump. The band sweeps once loading has lasted 300 ms while the request
// runs, holds still while the capsule shows a problem (plan 007, Decision 15), and freezes where it
// is while the skeleton fades into the content.
import { useTranslation } from 'react-i18next';
import { Platform, useWindowDimensions, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import { useStale } from '@/core/status';
import { SkeletonBlock, SkeletonProvider } from '@/ui/skeleton';

import { ChartPlaceholder } from '../chart/ChartPlaceholder';
import { PRICE_TEXT_SCALE_CAP } from '../header/PriceHeader';

const SELECTOR_HEIGHT = Platform.select({ ios: 32, default: 40 });

function scaled(size: number, fontScale: number, cap: number) {
  return size * Math.min(Math.max(fontScale, 1), cap);
}

export function DetailSkeleton({
  fetching,
  frozen = false,
}: {
  fetching: boolean;
  frozen?: boolean;
}) {
  const { t } = useTranslation('common');
  const stale = useStale();
  const { fontScale } = useWindowDimensions();
  return (
    <SkeletonProvider state={frozen ? 'frozen' : fetching && !stale ? 'running' : 'stopped'}>
      <View style={styles.screen} accessible accessibilityLabel={t('loading')}>
        <View style={styles.header}>
          <View style={styles.line(scaled(18, fontScale, 2))}>
            <SkeletonBlock width={180} height={scaled(13, fontScale, 2)} radius={6} />
          </View>
          <View style={styles.line(scaled(44, fontScale, PRICE_TEXT_SCALE_CAP))}>
            <SkeletonBlock
              width={200}
              height={scaled(38, fontScale, PRICE_TEXT_SCALE_CAP)}
              radius={10}
            />
          </View>
          <View style={styles.line(scaled(20, fontScale, 2))}>
            <SkeletonBlock width={220} height={scaled(15, fontScale, 2)} radius={7} />
          </View>
        </View>
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {/* The skeleton shows on the screen's first frame, with no fade. */}
          <LayoutAnimationConfig skipEntering>
            <ChartPlaceholder error={false} onRetry={() => undefined} />
          </LayoutAnimationConfig>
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
        <View style={styles.about}>
          <View style={styles.line(scaled(25, fontScale, 2))}>
            <SkeletonBlock width={80} height={scaled(20, fontScale, 2)} radius={6} />
          </View>
          <View style={styles.card}>
            <SkeletonBlock width="100%" height={14} radius={7} />
            <SkeletonBlock width="92%" height={14} radius={7} />
            <SkeletonBlock width="60%" height={14} radius={7} />
          </View>
        </View>
      </View>
    </SkeletonProvider>
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: { gap: 24 },
  // The header's own gaps, so the skeleton is as tall as the header it stands in for.
  header: { paddingHorizontal: 16, gap: 2, alignItems: 'flex-start' },
  line: (height: number) => ({ height, justifyContent: 'center' }),
  inset: { paddingHorizontal: 16, marginTop: -16 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16 },
  tile: { flexBasis: '45%', flexGrow: 1 },
  // As About lays out its title over its card.
  about: { paddingHorizontal: 16, gap: 8 },
  card: {
    padding: 16,
    gap: 8,
    borderRadius: theme.radius.card,
    borderCurve: 'continuous',
    backgroundColor: theme.colors.surface,
  },
}));
