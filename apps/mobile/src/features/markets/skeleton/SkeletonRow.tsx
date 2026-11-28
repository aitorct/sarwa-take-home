// A placeholder row, as plan 006, Decision 13, describes: the row's own frame, with invisible text
// in each slot, such as "AAPL", "Apple Inc." and "$000.00", and a block drawn inside each slot, so
// placeholders match real rows at every text size and in every language's layout.
//
// While the list loads, placeholder rows stand in for it, the first one carrying the only
// "Loading" element for screen readers. As the list arrives, every real row draws one over itself
// as an opaque overlay on `surface`, and one shared value fades them all out together.
import { createContext, use } from 'react';
import { Platform, Text, View, type TextStyle } from 'react-native';
import Animated, {
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  type EasingFunction,
  type SharedValue,
} from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import { duration, easing } from '@/ui/motion';
import { SkeletonBlock } from '@/ui/skeleton';

import {
  COLUMN_GAP,
  MONOGRAM_SIZE,
  ROW_TEXT_SCALE_CAP,
  type PlaceholderTexts,
  type RowLayout,
} from '../row/layout';
import { RowContent, sparklineGapStyle } from '../row/RowFrame';
import { SPARKLINE_HEIGHT, SPARKLINE_WIDTH } from '../sparkline/Sparkline';

// The texts that size the identity's slots. Never visible, never read. The price and change slots
// use the list's own templates, formatted for the locale, from the shared layout.
const SYMBOL = 'AAPL';
const NAME = 'Apple Inc.';

// Placeholders returning after the error or empty view fade in over `duration.standard`, as that
// view fades in over them: what appears fades in, and what it replaces goes at once.
const ENTER = FadeIn.duration(duration.standard)
  .easing(easing('fade') as EasingFunction)
  .reduceMotion(ReduceMotion.Never);

/** A slot: the text it would hold, invisible, with a block drawn inside its line box. */
export function Slot({ text, style }: { text: string; style: TextStyle }) {
  return (
    <View>
      <Text style={[style, styles.invisible]} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}>
        {text}
      </Text>
      <View style={styles.slotBlock}>
        <SkeletonBlock width="100%" height="100%" radius={4} />
      </View>
    </View>
  );
}

export function SkeletonRow({
  first,
  layout,
  templates,
}: {
  first: boolean;
  layout?: RowLayout;
  /** The list's templates, for the first frames before its layout is measured. */
  templates?: PlaceholderTexts;
}) {
  const textScale = layout?.textScale ?? 1;
  const texts = layout?.placeholder ?? templates;
  const sparkline = layout?.sparkline ?? { visible: true, gapAfter: COLUMN_GAP };
  const monogram = MONOGRAM_SIZE * textScale;
  return (
    <RowContent first={first} textScale={textScale}>
      <SkeletonBlock width={monogram} height={monogram} radius={monogram / 2} />
      <View style={styles.identity}>
        <Slot text={SYMBOL} style={styles.symbol} />
        <Slot text={NAME} style={styles.name} />
      </View>
      {sparkline.visible ? (
        <View style={sparklineGapStyle(sparkline.gapAfter)}>
          <SkeletonBlock width={SPARKLINE_WIDTH} height={SPARKLINE_HEIGHT} radius={6} />
        </View>
      ) : null}
      <View style={styles.price(layout?.priceWidth.live)}>
        {texts ? (
          <>
            <View style={styles.priceLine}>
              <Slot text={texts.price} style={styles.priceText} />
              {/* Until the layout is measured, the column is as wide as it will be: the spare
                  digit's. It shares the price's line, so the column's gap never counts it. */}
              {layout ? null : (
                <Text
                  style={[styles.priceText, styles.widthOnly]}
                  maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}
                >
                  {texts.spare}
                </Text>
              )}
            </View>
            <Slot text={texts.change} style={styles.change} />
          </>
        ) : null}
      </View>
    </RowContent>
  );
}

/** A placeholder row on its own, as the list shows while loading. */
export function PlaceholderRow({
  index,
  layout,
  templates,
  loadingLabel,
  fadeIn,
}: {
  index: number;
  layout?: RowLayout;
  templates: PlaceholderTexts;
  /** The first placeholder's label, the screen's one "Loading" element. */
  loadingLabel: string;
  /** Fades in, as when returning after the error or empty view, rather than showing at once. */
  fadeIn: boolean;
}) {
  const first = index === 0;
  return (
    <Animated.View
      entering={fadeIn ? ENTER : undefined}
      accessible={first}
      accessibilityLabel={first ? loadingLabel : undefined}
      accessibilityRole={first ? 'progressbar' : undefined}
      accessibilityElementsHidden={!first}
      importantForAccessibility={first ? 'yes' : 'no-hide-descendants'}
    >
      <SkeletonRow first={first} layout={layout} templates={templates} />
    </Animated.View>
  );
}

/** The fade from placeholders into content: whether rows draw an overlay, and its opacity. */
export type SkeletonFade = {
  active: boolean;
  progress: SharedValue<number>;
  /** A real row reports its layout, so the fade starts once rows are drawn. */
  onRowLayout: () => void;
};

export const SkeletonFadeContext = createContext<SkeletonFade | null>(null);

/** A real row's overlay during the fade, or nothing once it's done. */
export function SkeletonOverlay({ first, layout }: { first: boolean; layout?: RowLayout }) {
  const fade = use(SkeletonFadeContext);
  const style = useAnimatedStyle(() => ({ opacity: fade?.progress.get() ?? 0 }));
  if (!fade?.active) return null;
  return (
    <Animated.View
      style={[styles.overlay, style]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      // Android composites the overlay once, so its translucent frames stay cheap.
      needsOffscreenAlphaCompositing={Platform.OS === 'android'}
      renderToHardwareTextureAndroid={Platform.OS === 'android'}
    >
      <SkeletonRow first={first} layout={layout} />
    </Animated.View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Laid out but never drawn: Android still draws transparent text's glyphs.
  invisible: { opacity: 0 },
  // Widens its column and takes no height.
  widthOnly: { height: 0, opacity: 0, overflow: 'hidden' },
  priceLine: { alignItems: 'flex-end' },
  // Inside the text's line box, as a bar a little shorter than the line.
  slotBlock: { position: 'absolute', top: 3, bottom: 3, start: 0, end: 0 },
  identity: { flex: 1, minWidth: 0, alignItems: 'flex-start' },
  symbol: theme.typography.rowSymbol,
  name: theme.typography.rowName,
  price: (width: number | undefined) => ({ width, alignItems: 'flex-end', gap: theme.space[1] }),
  priceText: theme.typography.priceRow,
  change: theme.typography.changeRow,
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: theme.colors.surface },
}));
