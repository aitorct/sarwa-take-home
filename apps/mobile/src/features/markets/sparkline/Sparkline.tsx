// A row's 1D sparkline: one Skia canvas per row, as plan 006, Decision 4, decides, drawing the
// reference, the fetched series, the live tail and the live price in the tone of the day's change.
import type { SampledSeries } from '@markets/contracts';
import { View } from 'react-native';
import { Canvas, Path, Skia } from 'react-native-skia';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useLiveQuote, useQuoteTail } from '@/core/realtime';
import { useStale } from '@/core/status';

import { useDayPercent } from '../row/dayChange';
import { drawSparkline, type SparkFrame } from './path';
import { sparklineSeries, type SparkPoint } from './series';

export const SPARKLINE_WIDTH = 46;
export const SPARKLINE_HEIGHT = 24;
const STROKE = 1.6;
const FRAME: SparkFrame = { width: SPARKLINE_WIDTH, height: SPARKLINE_HEIGHT, inset: STROKE / 2 };

function skiaPath(points: readonly SparkPoint[]) {
  const builder = Skia.PathBuilder.Make();
  drawSparkline(points, FRAME, {
    moveTo: (x, y) => void builder.moveTo(x, y),
    lineTo: (x, y) => void builder.lineTo(x, y),
    bezierCurveTo: (x1, y1, x2, y2, x, y) => void builder.cubicTo(x1, y1, x2, y2, x, y),
    closePath: () => void builder.close(),
  });
  return builder.build();
}

export function Sparkline({ id, series }: { id: string; series: SampledSeries }) {
  const headline = useLiveQuote(id);
  const tail = useQuoteTail(id);
  const percent = useDayPercent(id);
  const stale = useStale();
  const { theme } = useUnistyles();

  if (!headline) return <View style={styles.frame} />;
  const path = skiaPath(sparklineSeries(series, tail.points, headline));
  const color = stale ? theme.colors.stale : theme.colors[percent?.tone ?? 'neutral'];

  return (
    <Canvas
      style={styles.frame}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path
        path={path}
        style="stroke"
        strokeWidth={STROKE}
        strokeCap="round"
        strokeJoin="round"
        color={color}
      />
    </Canvas>
  );
}

const styles = StyleSheet.create({
  frame: { width: SPARKLINE_WIDTH, height: SPARKLINE_HEIGHT },
});
