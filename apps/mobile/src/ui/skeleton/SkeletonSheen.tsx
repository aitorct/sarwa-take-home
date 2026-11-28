// A shimmer drawn along a Skia path, for a placeholder line: the chart's skeleton line and the iOS
// preview's week. It's the nearest SkeletonProvider's band, its own gradient at the band's screen
// position, faded with it, so it lines up with the skeleton blocks under the same provider.
//
// `useSkeletonSheen` reads that provider's clock and runs outside the Canvas: React context doesn't
// reach a Skia Canvas's children, which render through Skia's own reconciler. `SkeletonSheen`,
// inside the Canvas, only draws what it's given.
import { LinearGradient, Path, vec, type SkPath, type SkPoint } from 'react-native-skia';
import { useDerivedValue, type DerivedValue, type SharedValue } from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';

import { useSkeletonBand } from './Skeleton';

export type Sheen = {
  from: DerivedValue<SkPoint>;
  to: DerivedValue<SkPoint>;
  opacity: DerivedValue<number>;
  colors: string[];
};

/**
 * The sheen for a line in a Canvas whose start edge is at `originX` on screen, the screen's own
 * edge when left out; null outside a SkeletonProvider, where nothing shimmers.
 */
export function useSkeletonSheen(originX?: SharedValue<number>): Sheen | null {
  const band = useSkeletonBand();
  const { theme } = useUnistyles();
  const from = useDerivedValue(() =>
    vec((band ? band.start.get() : -1) - (originX ? originX.get() : 0), 0),
  );
  const to = useDerivedValue(() =>
    vec((band ? band.start.get() + band.width : 0) - (originX ? originX.get() : 0), 0),
  );
  const opacity = useDerivedValue(() => (band ? band.shown.get() : 0));
  if (!band) return null;
  const highlight = theme.colors.skeletonHighlight;
  return { from, to, opacity, colors: [`${highlight}00`, highlight, `${highlight}00`] };
}

/** Draws `sheen` along `path`, inside a Canvas. */
export function SkeletonSheen({
  sheen,
  path,
  strokeWidth,
}: {
  sheen: Sheen;
  path: SkPath;
  strokeWidth: number;
}) {
  return (
    <Path
      path={path}
      style="stroke"
      strokeWidth={strokeWidth}
      strokeCap="round"
      opacity={sheen.opacity}
    >
      <LinearGradient start={sheen.from} end={sheen.to} colors={sheen.colors} />
    </Path>
  );
}
