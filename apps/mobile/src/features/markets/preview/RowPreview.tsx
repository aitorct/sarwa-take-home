// The iOS long-press preview, as plan 008, Decision 7, describes: the stock's week drawn as its
// row's sparkline is, beside the live price and the week's change, so the number and the line
// always agree. The row already shows the day, so the preview shows the next range, 1W.
//
// - Its header is the row's own, the logo and the symbol with the watched star over the name, so
//   the bold word stays the same as the preview lifts out of the row.
// - Its layout, full or header only, is decided at press-in and kept while it shows, since iOS
//   reads the preview's size once, as it opens. The line is 96 points tall, about 3.5:1, near the
//   app's other charts, so a week isn't flattened.
// - Until the week arrives, a skeleton stands in for the change and the line, as one opaque layer
//   over the content, which fades once the week has laid out (motion.md 4.8). The change's block
//   covers a hidden placeholder, a one-digit change, so "Past week" sits where it will stay: digits
//   are tabular, so the usual week arrives without moving it. The block shimmers after
//   `delay.dimLoading`, and so does the line, with the same band drawn along it (plan 009). A cached
//   week shows with no skeleton. A request that fails while open keeps the size and the still line,
//   with "—" for the change.
// - While prices may be out of date, the price, change and line take the stale tone, and a clock
//   marks the price, as the row marks its own, in both layouts. It sits after the price, on the
//   side the start-aligned price leaves free, as the row's sits before its end-aligned price, at
//   0.8 of the price's size, the row's ratio. The price always leaves the clock's slot free, so a
//   change of state while the preview is open neither moves nor resizes it.
// - Screen readers get one element: the name and symbol, then the price and the week's change.
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Canvas, Path, Skia } from 'react-native-skia';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useAssetHistory, type ListedAsset } from '@/core/api';
import { getDeviceSettings } from '@/core/i18n';
import { useLiveQuote } from '@/core/realtime';
import { useStale } from '@/core/status';
import { formatPercent, formatPrice } from '@/lib/format';
import { Icon, ICON_BOX_SCALE } from '@/ui/icons';
import { AssetLogo } from '@/ui/logo';
import { duration, timing } from '@/ui/motion';
import {
  SkeletonBlock,
  SkeletonProvider,
  SkeletonSheen,
  useSkeletonSheen,
  type ShimmerState,
} from '@/ui/skeleton';

import { arrowed } from '../row/ChangeLabel';
import { ROW_TEXT_SCALE_CAP, rowTextScale } from '../row/layout';
import { Identity } from '../row/Identity';
import { drawSparkline } from '../sparkline/path';
import type { SparkPoint } from '../sparkline/series';
import { weekLine } from './weekLine';

export type PreviewLayout = 'full' | 'header';

const WIDTH = 370;
const FULL_HEIGHT = 256;
/** The text the preview's height makes room for at the default text size. */
const TEXT_HEIGHT = 116;
const STROKE = 2;
const LINE_HEIGHT = 96;
/** The stale clock after the price: 0.8 of `price-display`'s 40 points, as the row's 12 is of 15. */
const STALE_CLOCK = 32;
/** A one-digit change, the usual week's, whose formatted width holds the change's place. */
const PLACEHOLDER_RATIO = '0.0123';
// Built once on the JavaScript thread; the worklet captures the config itself.
const FADE = timing(duration.standard, 'fade');

/**
 * The preview's preferred size: 370 by 256 points at the default text size, at most the window's
 * width less 32, growing taller with the text, up to the row's cap, so the line keeps its 96
 * points. The header alone is 124 points: 16 at the top, the identity and the price, 12 between
 * them and 16 at the bottom.
 */
export function previewSize(
  window: { width: number; fontScale: number },
  layout: PreviewLayout,
): { width: number; height: number } {
  const scale = Math.min(window.fontScale, ROW_TEXT_SCALE_CAP);
  const grow = (scale - 1) * TEXT_HEIGHT;
  const width = Math.min(WIDTH, window.width - 32);
  if (layout === 'header') return { width, height: Math.round(16 + 12 + 16 + 80 * scale) };
  return { width, height: Math.round(FULL_HEIGHT + Math.max(0, grow)) };
}

/** Draws the week's points into a Skia path, inset by half its stroke so peaks aren't clipped. */
function weekPath(points: readonly SparkPoint[], size: { w: number; h: number }) {
  const builder = Skia.PathBuilder.Make();
  drawSparkline(
    points,
    { width: size.w, height: size.h, inset: STROKE / 2 },
    {
      moveTo: (x, y) => void builder.moveTo(x, y),
      lineTo: (x, y) => void builder.lineTo(x, y),
      bezierCurveTo: (x1, y1, x2, y2, x, y) => void builder.cubicTo(x1, y1, x2, y2, x, y),
      closePath: () => void builder.close(),
    },
  );
  return builder.build();
}

/** A line standing in for the week while it loads. */
function skeletonPath(size: { w: number; h: number }) {
  const builder = Skia.PathBuilder.Make();
  const mid = size.h / 2;
  builder.moveTo(STROKE, mid + size.h * 0.15);
  builder.cubicTo(
    size.w * 0.3,
    mid - size.h * 0.2,
    size.w * 0.55,
    mid + size.h * 0.25,
    size.w - STROKE,
    mid - size.h * 0.15,
  );
  return builder.build();
}

/** The week's skeleton line, swept by the screen's band at its own place on screen. */
function SkeletonLine({ size }: { size: { w: number; h: number } }) {
  const { theme } = useUnistyles();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const originX = useSharedValue(0);
  const sheen = useSkeletonSheen(originX);
  const path = skeletonPath(size);
  return (
    <View
      ref={ref}
      onLayout={() => ref.current?.measureInWindow((left: number) => originX.set(left))}
    >
      <Canvas style={styles.canvas(size)} pointerEvents="none">
        <Path
          path={path}
          style="stroke"
          strokeWidth={STROKE * 2}
          strokeCap="round"
          color={theme.colors.skeletonElevated}
        />
        {sheen ? <SkeletonSheen sheen={sheen} path={path} strokeWidth={STROKE * 2} /> : null}
      </Canvas>
    </View>
  );
}

export type PreviewStock = Pick<ListedAsset, 'id' | 'name' | 'symbol' | 'precision' | 'logoUrl'>;

export function RowPreview({ asset, layout }: { asset: PreviewStock; layout: PreviewLayout }) {
  const { t } = useTranslation(['markets', 'common']);
  // The monogram grows with the text up to the row's cap, as in the row.
  const textScale = rowTextScale(useWindowDimensions().fontScale);
  const { theme } = useUnistyles();
  const headline = useLiveQuote(asset.id);
  const stale = useStale(asset.id);
  const history = useAssetHistory(asset.id, '1W');
  const locale = getDeviceSettings().formattingLocale;
  const [size, setSize] = useState<{ w: number; h: number }>();
  const onLineLayout = (event: LayoutChangeEvent) =>
    setSize({ w: event.nativeEvent.layout.width, h: event.nativeEvent.layout.height });

  const week = history.data && headline ? weekLine(history.data.points, headline) : undefined;
  const percent = week?.ratio !== undefined ? formatPercent(week.ratio, { locale }) : undefined;
  const spoken =
    week?.ratio !== undefined ? formatPercent(week.ratio, { locale, signed: false }) : undefined;
  const price = headline
    ? formatPrice(headline.price, { locale, precision: asset.precision })
    : undefined;
  const tone = stale ? 'stale' : (percent?.tone ?? 'neutral');
  // The request failed while the preview showed: the size holds and the change reads "—".
  const failed = !history.data && history.isError;

  // The skeleton fades once the week has laid out; a week already cached shows with none.
  const [skeleton] = useState(() => !history.data);
  const cover = useSharedValue(skeleton ? 1 : 0);
  const ready = week !== undefined && size !== undefined;
  useEffect(() => {
    if (ready) cover.set(withTiming(0, FADE));
  }, [ready, cover]);
  const coverStyle = useAnimatedStyle(() => ({ opacity: cover.get() }));
  // The band sweeps while the week loads and the connection is fine, holds during the fade, and
  // stops once the request has failed.
  const shimmer: ShimmerState = ready
    ? 'frozen'
    : !skeleton || layout === 'header' || failed || stale
      ? 'stopped'
      : 'running';
  // Formatted in the user's locale, so "Past week" sits where the real change will leave it.
  const placeholder = arrowed(formatPercent(PLACEHOLDER_RATIO, { locale }).text, 'up', locale);

  // What the preview shows: the header alone speaks only its price, even once the week arrives.
  const value =
    price === undefined
      ? undefined
      : [
          spoken && layout === 'full'
            ? t(`preview.value.${spoken.tone}`, { price, percent: spoken.text })
            : price,
          stale ? t('row.stale') : '',
        ].join('');

  return (
    <SkeletonProvider state={shimmer}>
      <View
        style={styles.preview}
        accessible
        accessibilityLabel={t('row.label', { name: asset.name, symbol: asset.symbol })}
        accessibilityValue={value === undefined ? undefined : { text: value }}
      >
        <View style={styles.header}>
          <AssetLogo
            id={asset.id}
            symbol={asset.symbol}
            logoUrl={asset.logoUrl}
            scale={textScale}
          />
          <Identity id={asset.id} symbol={asset.symbol} name={asset.name} />
        </View>
        <View style={styles.priceLine}>
          <Text
            style={styles.price(stale)}
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}
          >
            {price ?? ' '}
          </Text>
          <View style={styles.clockSlot(textScale)}>
            {stale ? (
              <Icon
                name="stale"
                size={STALE_CLOCK}
                color={theme.colors.stale}
                maxScale={ROW_TEXT_SCALE_CAP}
                testID="stale-mark"
              />
            ) : null}
          </View>
        </View>
        {layout === 'full' ? (
          <>
            <View style={styles.changeLine}>
              {/* The slot is the change's own width, so its block stops 8 points short of "Past week". */}
              <View style={styles.changeSlot}>
                <Text style={styles.change(tone)} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}>
                  {percent
                    ? arrowed(percent.text, percent.tone, locale)
                    : failed
                      ? '—'
                      : placeholder}
                </Text>
                {skeleton && !failed ? (
                  // The change's block over its slot, fading with the line's.
                  <Animated.View
                    style={[StyleSheet.absoluteFill, styles.changeCover, coverStyle]}
                    pointerEvents="none"
                  >
                    <SkeletonBlock
                      width="100%"
                      height={14}
                      radius={4}
                      color={theme.colors.skeletonElevated}
                    />
                  </Animated.View>
                ) : null}
              </View>
              <Text style={styles.period} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}>
                {t('common:period.1W')}
              </Text>
            </View>
            <View style={styles.line} onLayout={onLineLayout}>
              {size && week ? (
                <Canvas style={styles.canvas(size)} pointerEvents="none">
                  <Path
                    path={weekPath(week.points, size)}
                    style="stroke"
                    strokeWidth={STROKE}
                    strokeCap="round"
                    strokeJoin="round"
                    color={theme.colors[tone]}
                  />
                </Canvas>
              ) : null}
              {skeleton && size ? (
                <Animated.View style={[StyleSheet.absoluteFill, styles.cover, coverStyle]}>
                  <SkeletonLine size={size} />
                </Animated.View>
              ) : null}
            </View>
          </>
        ) : null}
      </View>
    </SkeletonProvider>
  );
}

const styles = StyleSheet.create((theme) => ({
  preview: {
    flex: 1,
    backgroundColor: theme.colors.surfaceElevated,
    paddingTop: theme.space[4],
    paddingHorizontal: theme.space[4],
    paddingBottom: theme.space[4],
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.space[3] },
  priceLine: { flexDirection: 'row', alignItems: 'center', marginTop: theme.space[3] },
  price: (stale: boolean) => ({
    ...theme.typography.priceDisplay,
    color: stale ? theme.colors.stale : theme.colors.textPrimary,
    flexShrink: 1,
  }),
  // The clock's box at its text scale, after an 8-point gap.
  clockSlot: (scale: number) => ({
    width: STALE_CLOCK * ICON_BOX_SCALE * scale + theme.space[2],
    paddingStart: theme.space[2],
  }),
  changeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[1],
    marginTop: theme.space[1],
  },
  changeSlot: { marginEnd: theme.space[1] },
  change: (tone: 'up' | 'down' | 'neutral' | 'stale') => ({
    ...theme.typography.changeDetail,
    color: theme.colors[tone],
  }),
  period: { ...theme.typography.contextLabel, color: theme.colors.textSecondary },
  line: { flex: 1, minHeight: LINE_HEIGHT, marginTop: theme.space[3] },
  canvas: (size: { w: number; h: number }) => ({ width: size.w, height: size.h }),
  cover: { backgroundColor: theme.colors.surfaceElevated },
  changeCover: { justifyContent: 'center', backgroundColor: theme.colors.surfaceElevated },
}));
