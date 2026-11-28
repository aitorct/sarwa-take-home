// The chart's place while it has no line to draw: a still skeleton line, which holds still because
// the chart's loading shows in the header and the capsule; and after an error while connected, the
// same line under a glyph, a message and a bordered Try again (plan 007, Decision 6). It fades in
// and out over `duration.standard`, as the skeletons do.
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, useWindowDimensions, View } from 'react-native';
import { Path, Canvas, Skia } from 'react-native-skia';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Icon } from '@/ui/icons';
import { duration, easing } from '@/ui/motion';
import { Button } from '@/ui/native';

import { chartBand, PLOT_HEIGHT } from './PriceChart';

/** The error's message grows with the text size up to this scale, so it fits the chart's box. */
const MESSAGE_SCALE_CAP = 1.5;

const FADE_IN = FadeIn.duration(duration.standard)
  .easing(easing('fade'))
  .reduceMotion(ReduceMotion.Never);
const FADE_OUT = FadeOut.duration(duration.standard)
  .easing(easing('fade'))
  .reduceMotion(ReduceMotion.Never);

/** A gentle rising wave across the chart, the skeleton card's line. */
function skeletonLine(width: number, top: number, height: number) {
  const builder = Skia.PathBuilder.Make();
  const steps = 48;
  for (let index = 0; index <= steps; index++) {
    const x = (index / steps) * width;
    const rise = 1 - index / steps;
    const y = top + height * (0.35 + 0.4 * rise) + Math.sin(index / 3.2) * height * 0.06;
    if (index === 0) builder.moveTo(x, y);
    else builder.lineTo(x, y);
  }
  return builder.build();
}

export function ChartPlaceholder({ error, onRetry }: { error: boolean; onRetry: () => void }) {
  const { t } = useTranslation(['asset-detail', 'common']);
  const { theme } = useUnistyles();
  const { width, fontScale } = useWindowDimensions();
  const band = chartBand(fontScale);
  const height = PLOT_HEIGHT + band * 2;
  const line = useMemo(() => skeletonLine(width, band, PLOT_HEIGHT), [width, band]);

  return (
    <Animated.View entering={FADE_IN} exiting={FADE_OUT} style={styles.box(height)}>
      <Canvas
        style={StyleSheet.absoluteFill}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Path
          path={line}
          style="stroke"
          strokeWidth={3}
          strokeCap="round"
          color={theme.colors.skeleton}
        />
      </Canvas>
      {error ? (
        <View style={styles.error}>
          <Icon
            name="rangeError"
            size={28}
            color={theme.colors.textTertiary}
            maxScale={MESSAGE_SCALE_CAP}
          />
          <Text
            style={styles.message}
            maxFontSizeMultiplier={MESSAGE_SCALE_CAP}
            accessibilityRole="text"
          >
            {t('chart.error')}
          </Text>
          <Button label={t('common:tryAgain')} onPress={onRetry} variant="bordered" />
        </View>
      ) : (
        <View style={StyleSheet.absoluteFill} accessible accessibilityLabel={t('common:loading')} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create((theme) => ({
  box: (height: number) => ({ height, width: '100%', justifyContent: 'center' }),
  error: {
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 32,
  },
  message: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    textAlign: 'center',
  },
}));
