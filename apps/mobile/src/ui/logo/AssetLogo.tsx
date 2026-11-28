// A company's logo in its circle, everywhere one shows: rows, tiles, the iOS preview and the detail
// screen's bar title, as plan 009, Decision 5, describes, so the ring, the cache and the fallback
// can't drift between places.
//
// - While a logo is expected, the circle is filled with `skeleton`, the placeholder's own color,
//   and the image sits over it, clipped to the circle, so a logo still loading looks like the
//   placeholder it replaces and never shows a letter first (plan 009). A one-pixel ring in
//   `logo-ring` sits on top and never fades, so the outline and the diameter never change.
// - A logo already in memory shows on the view's first frame with no fade. One from disk or the
//   network arrives a frame or more later and dissolves in over the empty circle, under reduced
//   motion too, through expo-image's own transition.
// - A recycled row's image clears in the frame it's reused, through its recycling key.
// - The monogram is the fallback: it shows for an asset with no logo, and for a failed logo until
//   prices are live again or the user pulls to refresh.
// - The image is laid out at the row's size and scaled down to smaller circles, so the detail bar
//   and the tiles reuse the row's decoded bitmap: Glide, on Android, keys its memory cache by the
//   view's laid-out size, which a transform doesn't change (plan 009, task 8).
import { Image, type ImageErrorEventData } from 'expo-image';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { duration } from '../motion';
import { MONOGRAM_SIZE } from '../theme';
import { recordLogoFailure, useLogoFailed } from './failed';
import { Monogram } from './Monogram';

export const LOGO_TRANSITION = {
  duration: duration.fast,
  effect: 'cross-dissolve',
  timing: 'linear',
  skipOnCacheHit: 'memory',
} as const;

/** The ring's width, in points: one pixel at the mockups' scale. */
const RING_WIDTH = 1;

export type AssetLogoProps = {
  id: string;
  symbol: string;
  /** The asset's `logoUrl`; without one, the monogram shows. */
  logoUrl: string | undefined;
  /** The circle's size before the text scale, in points: 36 in rows and the preview, 24 in tiles and the bar title. */
  size?: number;
  /** The text scale, capped where the caller caps its text. */
  scale: number;
};

export function AssetLogo({ id, symbol, logoUrl, size = MONOGRAM_SIZE, scale }: AssetLogoProps) {
  const failed = useLogoFailed(logoUrl);
  const diameter = size * scale;
  const decoded = MONOGRAM_SIZE * scale;
  const expected = logoUrl !== undefined && !failed;
  return (
    <View
      style={[styles.circle(diameter), expected && styles.loading]}
      // The name or the symbol beside it already reads; Smart Invert leaves the mark as drawn.
      importantForAccessibility="no-hide-descendants"
      accessibilityIgnoresInvertColors
    >
      {expected ? (
        <Image
          source={logoUrl}
          recyclingKey={id}
          cachePolicy="memory-disk"
          transition={LOGO_TRANSITION}
          style={styles.image(decoded, diameter)}
          onError={(event: ImageErrorEventData) => recordLogoFailure(logoUrl, event.error)}
          testID={`logo-${id}-image`}
        />
      ) : (
        <Monogram id={id} symbol={symbol} scale={scale} size={size} />
      )}
      <View pointerEvents="none" style={styles.ring(diameter)} />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  circle: (diameter: number) => ({
    width: diameter,
    height: diameter,
    borderRadius: diameter / 2,
    overflow: 'hidden',
  }),
  /** Under a logo still loading: the placeholder's own color. */
  loading: { backgroundColor: theme.colors.skeleton },
  /** Laid out at the row's size and scaled to the circle's, centered in it. */
  image: (decoded: number, diameter: number) => ({
    position: 'absolute',
    width: decoded,
    height: decoded,
    top: (diameter - decoded) / 2,
    start: (diameter - decoded) / 2,
    transform: decoded === diameter ? [] : [{ scale: diameter / decoded }],
  }),
  ring: (diameter: number) => ({
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
    end: 0,
    borderRadius: diameter / 2,
    borderWidth: RING_WIDTH,
    borderColor: theme.colors.logoRing,
  }),
}));
