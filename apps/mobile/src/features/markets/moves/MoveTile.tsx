// A Biggest moves tile (plan 009, Decisions 2 and 3): the label, "Biggest rise" or "Biggest fall",
// with the stale clock's slot at its end; then the stock's logo, its symbol over its 24-hour change,
// and the row's own sparkline, from the same component and data, so a tile's line is the row's
// line. It's the row's element too, through RowA11y's tile variant: a tap opens the stock, press-in
// prefetches, and long-press opens the row's menu.
//
// A new leader fades through: the old stock fades out, then the new one fades in, so two symbols and
// changes never blend mid-fade (chosen over a cross-fade on the simulator, plan 009). One that
// arrived with a snapshot, the list or a new reference shows at once, as prices update with no roll.
// The fade animates only the layers' opacity, never the sparkline's shared values, and stays under
// reduced motion, as the app's other fades do. A
// pressed tile, or one whose own menu or iOS preview is open, keeps its stock, so the menu acts on
// the stock it opened for and the preview's link never changes while it shows; a press finishes a
// running fade. With no stock on its side, the tile shows "No rises" or "No falls" at the same
// height, and isn't a button.
import { use, useCallback, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Text, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';

import type { ListedAsset } from '@/core/api';
import { useQuoteSubscription, type Leader } from '@/core/realtime';
import { useStale } from '@/core/status';
import { Icon, ICON_BOX_SCALE } from '@/ui/icons';
import { AssetLogo } from '@/ui/logo';
import { duration, timing } from '@/ui/motion';
import { SkeletonBlock } from '@/ui/skeleton';

import { ChangeLabel } from '../row/ChangeLabel';
import { CLOCK_SIZE, ROW_TEXT_SCALE_CAP, type RowLayout } from '../row/layout';
import { RowA11y } from '../row/RowA11y';
import { SkeletonFadeContext, Slot } from '../skeleton/SkeletonRow';
import { Sparkline, SPARKLINE_HEIGHT, SPARKLINE_WIDTH } from '../sparkline/Sparkline';
import {
  TILE_INNER_GAP,
  TILE_LOGO_SIZE,
  TILE_PADDING,
  TILE_SPARKLINE_GAP,
  type TileLayout,
  tileSparklineScale,
} from './tileLayout';

// Built once on the JavaScript thread; the worklets capture the configs themselves.
const FADE_OUT = timing(duration.press, 'fade');
const FADE_IN = timing(duration.standard, 'fade');
// A fade whose end never reports, as when the app goes to the background mid-fade, drops its
// outgoing layer after twice its length, so the tile never keeps drawing it.
const FADE_TIMEOUT_MS = (duration.press + duration.standard) * 2;

// The text a placeholder's symbol slot holds, invisible. Never read.
const SYMBOL_SAMPLE = 'AAPL';

export type Side = 'rise' | 'fall';

/** The tile's label line, with the stale clock's slot always kept at its end, so nothing moves. */
function TileLabel({ label, textScale, id }: { label: string; textScale: number; id?: string }) {
  const stale = useStale(id);
  const { theme } = useUnistyles();
  return (
    <View style={styles.labelLine}>
      <Text style={styles.label} numberOfLines={1} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}>
        {label}
      </Text>
      <View style={styles.clockSlot(textScale)}>
        {stale ? (
          <Icon
            name="stale"
            size={CLOCK_SIZE}
            color={theme.colors.stale}
            maxScale={ROW_TEXT_SCALE_CAP}
            testID="tile-stale-mark"
          />
        ) : null}
      </View>
    </View>
  );
}

/** The stock's part of the tile: its logo, its symbol over its change, and its sparkline. */
function TileStock({
  asset,
  textScale,
  tiles,
}: {
  asset: ListedAsset;
  textScale: number;
  tiles: TileLayout;
}) {
  return (
    <View style={styles.content(textScale)}>
      <AssetLogo
        id={asset.id}
        symbol={asset.symbol}
        logoUrl={asset.logoUrl}
        scale={textScale}
        size={TILE_LOGO_SIZE}
      />
      <View style={styles.text}>
        <Text style={styles.symbol} numberOfLines={1} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}>
          {asset.symbol}
        </Text>
        <ChangeLabel id={asset.id} />
      </View>
      {tiles === 'compact' ? null : (
        <View style={styles.sparkline}>
          <Sparkline
            id={asset.id}
            series={asset.sparkline}
            scale={tileSparklineScale(tiles, textScale)}
          />
        </View>
      )}
    </View>
  );
}

/** A placeholder for the stock's part: blocks where its logo, text and sparkline go. */
export function TileStockPlaceholder({ layout }: { layout: RowLayout | undefined }) {
  const textScale = layout?.textScale ?? 1;
  const logo = TILE_LOGO_SIZE * textScale;
  const spark = tileSparklineScale(layout?.tiles ?? 'sparkline', textScale);
  return (
    <View style={styles.content(textScale)}>
      <SkeletonBlock width={logo} height={logo} radius={logo / 2} />
      <View style={styles.text}>
        <Slot text={SYMBOL_SAMPLE} style={styles.symbol} />
        <Slot text={layout?.placeholder.change ?? ''} style={styles.changeSample} />
      </View>
      {layout?.tiles === 'compact' ? null : (
        <View style={styles.sparkline}>
          <SkeletonBlock
            width={SPARKLINE_WIDTH * spark}
            height={SPARKLINE_HEIGHT * spark}
            radius={6}
          />
        </View>
      )}
    </View>
  );
}

/** A tile while the list loads: its real label, and blocks for the stock. */
export function TilePlaceholder({
  side,
  layout,
  observe,
  onLayout,
}: {
  side: Side;
  layout: RowLayout | undefined;
  onLayout?: () => void;
  observe?: React.Ref<React.ComponentRef<typeof View>>;
}) {
  const { t } = useTranslation('markets');
  return (
    <View
      ref={observe}
      onLayout={onLayout}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.tile, styles.surface, styles.slot(layout?.tiles ?? 'sparkline')]}
    >
      <TileLabel
        label={t(side === 'rise' ? 'moves.rise' : 'moves.fall')}
        textScale={layout?.textScale ?? 1}
      />
      <TileStockPlaceholder layout={layout} />
    </View>
  );
}

/**
 * The outgoing stock under the incoming one, each layer fading on the UI thread: the outgoing out
 * over `duration.press`, then the incoming in over `duration.standard`.
 */
function Fading({
  outgoing,
  incoming,
  generation,
  onFaded,
}: {
  outgoing: ReactNode;
  incoming: ReactNode;
  generation: number;
  onFaded: (generation: number) => void;
}) {
  const out = useSharedValue(1);
  const into = useSharedValue(0);
  useEffect(() => {
    const finish = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(onFaded, generation);
    };
    out.set(withTiming(0, FADE_OUT));
    into.set(withDelay(duration.press, withTiming(1, FADE_IN, finish), ReduceMotion.Never));
  }, [generation, onFaded, out, into]);
  const outStyle = useAnimatedStyle(() => ({ opacity: out.get() }));
  const inStyle = useAnimatedStyle(() => ({ opacity: into.get() }));
  const android = Platform.OS === 'android';
  return (
    <View>
      <Animated.View
        style={[styles.under, outStyle]}
        needsOffscreenAlphaCompositing={android}
        renderToHardwareTextureAndroid={android}
      >
        {outgoing}
      </Animated.View>
      {/* Opaque, so at full opacity the outgoing stock no longer shows through. */}
      <Animated.View
        style={[styles.surface, inStyle]}
        needsOffscreenAlphaCompositing={android}
        renderToHardwareTextureAndroid={android}
      >
        {incoming}
      </Animated.View>
    </View>
  );
}

/** The list's placeholder fade, over the stock's part, as rows draw theirs over themselves. */
function FadeOverlay({ layout }: { layout: RowLayout | undefined }) {
  const fade = use(SkeletonFadeContext);
  const style = useAnimatedStyle(() => ({ opacity: fade?.progress.get() ?? 0 }));
  if (!fade?.active) return null;
  const android = Platform.OS === 'android';
  return (
    <Animated.View
      style={[styles.overlay, style]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      needsOffscreenAlphaCompositing={android}
      renderToHardwareTextureAndroid={android}
    >
      <TileStockPlaceholder layout={layout} />
    </Animated.View>
  );
}

type Shown = {
  /** The stock the tile shows, or none on its side. */
  id: string | undefined;
  /** The stock fading out under it, if a fade runs. */
  outgoing: string | undefined;
  /** Counts changes, so a fade that ends late never drops a newer one. */
  generation: number;
};

export function MoveTile({
  side,
  leader,
  focused,
  visible,
  observe,
  onLayout,
  assets,
  layout,
}: {
  side: Side;
  leader: Leader | undefined;
  focused: boolean;
  visible: boolean;
  onLayout?: () => void;
  observe: React.Ref<React.ComponentRef<typeof View>>;
  /** The listed stocks by id, for the leader and the stock fading out. */
  assets: ReadonlyMap<string, ListedAsset>;
  layout: RowLayout | undefined;
}) {
  const { t } = useTranslation('markets');
  const label = t(side === 'rise' ? 'moves.rise' : 'moves.fall');
  const textScale = layout?.textScale ?? 1;
  const tiles = layout?.tiles ?? 'sparkline';

  const [shown, setShown] = useState<Shown>({ id: leader?.id, outgoing: undefined, generation: 0 });
  const [pressed, setPressed] = useState(false);
  // The tile's own menu or preview, reported by its element: another element for the same stock,
  // such as its row's menu, doesn't hold it.
  const [open, setOpen] = useState(false);
  // A pressed tile, or one whose menu or preview is open, keeps its stock until it's let go.
  if (!pressed && !open && leader?.id !== shown.id) {
    const fades = leader !== undefined && !leader.instant && shown.id !== undefined;
    setShown({
      id: leader?.id,
      outgoing: fades ? shown.id : undefined,
      generation: shown.generation + 1,
    });
  }
  // Stable, so the running fade's effect never restarts it.
  const onFaded = useCallback(
    (generation: number) =>
      setShown((current) =>
        current.generation === generation ? { ...current, outgoing: undefined } : current,
      ),
    [],
  );
  const fading = shown.outgoing !== undefined;
  useEffect(() => {
    if (!fading) return;
    const timer = setTimeout(() => onFaded(shown.generation), FADE_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [fading, shown.generation, onFaded]);
  const onPressChange = (next: boolean) => {
    setPressed(next);
    // A press finishes a running fade, so the tile shows the stock it opens.
    if (next) setShown((current) => ({ ...current, outgoing: undefined }));
  };

  const asset = shown.id === undefined ? undefined : assets.get(shown.id);
  useQuoteSubscription(asset ? [asset.id] : [], focused && (visible || pressed || open));
  if (shown.id && !asset)
    return <TilePlaceholder side={side} layout={layout} observe={observe} onLayout={onLayout} />;
  if (!asset) {
    const message = t(side === 'rise' ? 'moves.none.rise' : 'moves.none.fall');
    return (
      <View
        ref={observe}
        onLayout={onLayout}
        style={[styles.tile, styles.surface, styles.slot(tiles)]}
        accessible
        accessibilityLabel={t('moves.empty', { label, message })}
      >
        <TileLabel label={label} textScale={textScale} />
        <View style={styles.message(textScale)}>
          <Text style={styles.messageText} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}>
            {message}
          </Text>
        </View>
      </View>
    );
  }

  const outgoing = shown.outgoing === undefined ? undefined : assets.get(shown.outgoing);
  const stock = <TileStock asset={asset} textScale={textScale} tiles={tiles} />;
  return (
    <View ref={observe} onLayout={onLayout} style={styles.slot(tiles)}>
      <RowA11y
        id={asset.id}
        name={asset.name}
        symbol={asset.symbol}
        precision={asset.precision}
        logoUrl={asset.logoUrl}
        variant="tile"
        tileLabel={label}
        onPressChange={onPressChange}
        onOpenChange={setOpen}
        // The fall tile sits at the end, so its menu hangs from its end edge and opens over it,
        // not over the rise tile.
        menuEdge={side === 'fall' ? 'end' : 'start'}
      >
        <View style={styles.tile}>
          <TileLabel id={asset.id} label={label} textScale={textScale} />
          <View>
            {outgoing ? (
              <Fading
                key={shown.generation}
                outgoing={<TileStock asset={outgoing} textScale={textScale} tiles={tiles} />}
                incoming={stock}
                generation={shown.generation}
                onFaded={onFaded}
              />
            ) : (
              stock
            )}
            <FadeOverlay layout={layout} />
          </View>
        </View>
      </RowA11y>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Side by side, each takes half the frame; stacked, each takes its whole width.
  slot: (tiles: TileLayout) => (tiles === 'stacked' ? {} : { flex: 1, minWidth: 0 }),
  tile: {
    paddingTop: TILE_PADDING,
    paddingBottom: theme.space[3],
    paddingHorizontal: TILE_PADDING,
    gap: theme.space[1],
  },
  surface: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.frameTile },
  labelLine: { flexDirection: 'row', alignItems: 'center', gap: theme.space[1] },
  label: { ...theme.typography.caption, color: theme.colors.textSecondary, flexShrink: 1 },
  // Kept whether or not the clock shows, at the start of the line in right-to-left layouts.
  clockSlot: (textScale: number) => ({
    marginStart: 'auto',
    width: CLOCK_SIZE * ICON_BOX_SCALE * textScale,
    alignItems: 'flex-end',
  }),
  // At least as tall as the symbol over the change, so a tile with a message matches one with a
  // stock.
  content: (textScale: number) => ({
    flexDirection: 'row',
    alignItems: 'center',
    gap: TILE_INNER_GAP,
    minHeight: 36 * textScale,
  }),
  text: { flex: 1, minWidth: 0, alignItems: 'flex-start' },
  // The text column's gap is the logo's; the sparkline sits closer, as the layout measures it.
  sparkline: { marginStart: TILE_SPARKLINE_GAP - TILE_INNER_GAP },
  symbol: { ...theme.typography.rowSymbol, color: theme.colors.textPrimary },
  changeSample: theme.typography.changeRow,
  message: (textScale: number) => ({ minHeight: 36 * textScale, justifyContent: 'center' }),
  messageText: { ...theme.typography.rowName, color: theme.colors.textSecondary },
  under: { ...StyleSheet.absoluteFillObject },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: theme.colors.surface },
}));
