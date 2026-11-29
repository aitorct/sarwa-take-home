// The detail screen's header block, as plan 007, Decision 9, describes: the identity line, the
// rolling price, the change over the shown range in one tone, and one context label with three
// states: the scrubbed time, "Last updated" while stale, or the period. It reads the list cache's
// asset, so a stock opened from a row shows its price on the first frame. Screen readers get the
// block as one element.
import { RANGE_IDS as RANGES, type Range } from '@markets/contracts';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { getDeviceSettings, useDeviceTimeZone } from '@/core/i18n';
import { useLiveQuote } from '@/core/realtime';
import { useStale } from '@/core/status';
import {
  formatChange,
  formatChartTime,
  formatDateTime,
  formatPercent,
  formatPrice,
  formatPriceParts,
  formatTime,
  inReadingOrder,
  isolated,
  isSameDay,
  type FormattingLocale,
  type Tone,
} from '@/lib/format';
import { Icon } from '@/ui/icons';
import {
  duration,
  easing,
  RollingNumber,
  timing,
  useMotionPreference,
  type RollMode,
} from '@/ui/motion';

import { useScrub, type ScrubStore } from '../chart/scrub';
import { useRangeChange, type RangeChange } from './rangeChange';
import { useMinute } from './useMinute';

/** The price grows with the system's text size up to this scale, so it stays on one line. */
export const PRICE_TEXT_SCALE_CAP = 1.3;
/** Header text other than the price grows up to Android's largest scale. */
const TEXT_SCALE_CAP = 2;
/** A no-break space, so an arrow, an amount and its sign never part. */
const NBSP = ' ';
/** The arrows before a change, which don't mirror in right-to-left layouts. */
const ARROWS: Record<Tone, string> = { up: `▲${NBSP}`, down: `▼${NBSP}`, neutral: '' };

export type HeaderAsset = Readonly<{
  id: string;
  name: string;
  /** The sector's translated name, or undefined for a code the app doesn't know. */
  sector: string | undefined;
  precision: number;
}>;

export type PriceHeaderProps = {
  asset: HeaderAsset;
  /** The range the change measures and the period names, which can trail the selection. */
  range: Range;
  /** The shown range's first price, for every range but 1D, whose reference is the quote's. */
  base: string | undefined;
  /** Whether the change shows "—": while a slow range loads or after its error, except on 1D. */
  unavailable: boolean;
  scrub: ScrubStore;
};

const TONE_FADE = timing(duration.fast, 'out');

/**
 * The change line's color: a tick that changes the tone moves to the new color over
 * `duration.fast`, while the sign and arrow switch with the text. A scrub, reduced motion, a change
 * of theme and going stale or live again switch it at once, as the header's other parts do.
 */
function useToneColor(color: string, tone: Tone | 'stale', atOnce: boolean) {
  const shown = useSharedValue(color);
  const previousTone = useRef(tone);
  // A scrub's release switches at once too, since the render after it is no longer scrubbing.
  const wasAtOnce = useRef(atOnce);
  useEffect(() => {
    const crossing =
      tone !== 'stale' && previousTone.current !== 'stale' && tone !== previousTone.current;
    const animate = crossing && !atOnce && !wasAtOnce.current;
    previousTone.current = tone;
    wasAtOnce.current = atOnce;
    shown.set(animate ? withTiming(color, TONE_FADE) : color);
  }, [color, tone, atOnce, shown]);
  return useAnimatedStyle(() => ({ color: shown.get() }));
}

/**
 * The change as the line shows it: "▲ +$2.31 (+1.25%)", or the amount alone with no percent. In
 * Arabic the line reads from the right in the same order, arrow first (record 0014).
 */
export function changeText(
  change: Pick<RangeChange, 'change' | 'percent' | 'tone'>,
  locale: FormattingLocale,
): string {
  if (!change.percent) return change.change;
  return inReadingOrder(`${ARROWS[change.tone]}${change.change}${NBSP}(${change.percent})`, locale);
}

/**
 * The context label's fade: a new label fades in, and the old one goes at once. An exit animation
 * is fixed when the old label last rendered, so as a scrub started the period would fade out over
 * the scrubbed time.
 */
function fade(reduced: boolean) {
  const ms = reduced ? 0 : duration.fast;
  return {
    entering: FadeIn.duration(ms).easing(easing('out')).reduceMotion(ReduceMotion.Never),
  };
}

export function PriceHeader({ asset, range, base, unavailable, scrub }: PriceHeaderProps) {
  const { t } = useTranslation(['asset-detail', 'common']);
  const { theme } = useUnistyles();
  const { formattingLocale: locale, hour12 } = getDeviceSettings();
  const timeZone = useDeviceTimeZone();
  const reduced = useMotionPreference();
  const headline = useLiveQuote(asset.id);
  const stale = useStale(asset.id);
  const scrubbed = useScrub(scrub);
  const now = useMinute();
  const live = useRangeChange({ id: asset.id, range, base, precision: asset.precision });
  const dash = unavailable && range !== '1D';

  // The roll: up or down with a live tick, the shortest way back on a scrub's release, and never
  // on open, on a snapshot, while stale or as a scrub jumps. The release's roll lasts until the
  // price shows something else.
  const point = scrubbed ? scrubbed.points[scrubbed.index] : undefined;
  const priceText = point?.raw ?? headline?.price;
  const [scrubbing, setScrubbing] = useState(false);
  const [releaseText, setReleaseText] = useState<string | null>(null);
  if (scrubbing !== (scrubbed !== null)) {
    setScrubbing(scrubbed !== null);
    setReleaseText(scrubbed === null ? (headline?.price ?? null) : null);
  } else if (releaseText !== null && priceText !== releaseText) {
    setReleaseText(null);
  }
  const mode: RollMode =
    point || stale
      ? 'none'
      : releaseText !== null && priceText === releaseText
        ? 'shortest'
        : (headline?.move ?? 'none');

  const shown = point ?? live;
  const tone: Tone | 'stale' = stale ? 'stale' : shown.tone;
  const changeColor = useToneColor(theme.colors[tone], tone, point !== undefined || reduced);

  // The context label: the scrubbed time, "Last updated" while stale, otherwise the period.
  const lastUpdated =
    headline &&
    t('lastUpdated', {
      time: (isSameDay(headline.changedAt, now, { locale, timeZone })
        ? formatTime
        : formatDateTime)(headline.changedAt, { locale, hour12, timeZone }),
    });
  const label = point
    ? { key: `scrub`, text: point.time, clock: false }
    : stale && lastUpdated
      ? { key: 'stale', text: lastUpdated, clock: true }
      : { key: `period-${range}`, text: t(`common:period.${range}`), clock: false };
  // The label switches at once as a scrub starts and moves, and fades in otherwise.
  const labelFade = fade(reduced || point !== undefined);

  const spoken = useSpokenLabel({ asset, range, dash, stale, point, live, priceText });
  const inline = useLabelPlacement(headline?.price, asset.precision);

  return (
    <View style={styles.block} accessible accessibilityLabel={spoken}>
      {/* The block speaks as one element, so its parts are hidden from screen readers. */}
      <View
        style={styles.parts}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Text style={styles.identity} maxFontSizeMultiplier={TEXT_SCALE_CAP}>
          {/* In Arabic the line reads from the right, with the English name in its own
              direction, so "Inc." keeps its period (record 0014). */}
          {inReadingOrder('', locale)}
          {/* A nested text's style isn't updated by Unistyles on a theme change, so its color
              comes from the theme in render. */}
          <Text style={[styles.name, { color: theme.colors.textPrimary }]}>
            {isolated(asset.name, locale)}
          </Text>
          {asset.sector ? ` ·${NBSP}${asset.sector}` : null}
        </Text>
        {priceText !== undefined ? (
          <RollingNumber
            parts={formatPriceParts(priceText, { locale, precision: asset.precision })}
            mode={mode}
            accessibilityLabel={formatPrice(priceText, { locale, precision: asset.precision })}
            style={stale ? styles.priceStale : styles.price}
            maxFontSizeMultiplier={PRICE_TEXT_SCALE_CAP}
          />
        ) : null}
        <View style={styles.changeRow(inline.value)}>
          <Animated.Text
            style={[styles.change, changeColor]}
            maxFontSizeMultiplier={TEXT_SCALE_CAP}
          >
            {dash && !point ? '—' : changeText(shown, locale)}
          </Animated.Text>
          <Animated.View key={label.key} {...labelFade} style={styles.labelRow}>
            {label.clock ? (
              <Icon
                name="stale"
                size={13}
                color={theme.colors.textSecondary}
                maxScale={TEXT_SCALE_CAP}
              />
            ) : null}
            <Text style={styles.label} maxFontSizeMultiplier={TEXT_SCALE_CAP}>
              {label.text}
            </Text>
          </Animated.View>
        </View>
        {inline.measure}
      </View>
    </View>
  );
}

/**
 * The block's one spoken label: the identity, the price, the change in words and the period, each
 * tone a whole template so Spanish word order works; while scrubbed, the point's time first.
 */
function useSpokenLabel({
  asset,
  range,
  dash,
  stale,
  point,
  live,
  priceText,
}: {
  asset: HeaderAsset;
  range: Range;
  dash: boolean;
  stale: boolean;
  point: { time: string; price: string; spokenPercent: string; tone: Tone } | undefined;
  live: RangeChange;
  priceText: string | undefined;
}): string {
  const { t } = useTranslation(['asset-detail', 'common']);
  const { formattingLocale: locale } = getDeviceSettings();
  const identity = asset.sector
    ? t('header.identity', { name: asset.name, sector: asset.sector })
    : asset.name;
  const price =
    priceText === undefined ? '' : formatPrice(priceText, { locale, precision: asset.precision });
  const suffix = stale ? t('header.stale') : '';
  if (point) {
    const direction = t(`header.direction.${point.tone}`, { percent: point.spokenPercent });
    return t('header.scrubbed', { time: point.time, identity, price, direction }) + suffix;
  }
  const period = t(`common:periodSpoken.${range}`);
  const form = dash || !live.percent ? 'none' : live.tone;
  return (
    t(`header.spoken.${form}`, {
      identity,
      price,
      change: live.spokenChange,
      percent: live.spokenPercent,
      period,
    }) + suffix
  );
}

/** Where the context label sits, remembered for the session by language, text size and digits. */
const placements = new Map<string, boolean>();

/**
 * Whether the context label fits after the change, decided once per language, text size and the
 * number of digits in the price, never per render or per range, so the header never gains or loses
 * a line as the range changes, a price goes stale or a scrub moves. It measures, with hidden text,
 * the widest change the price can show beside the widest label: every period, every range's
 * scrubbed time, and "Last updated" with a time. "Last updated" with a date, shown only when the
 * last price isn't from today, wraps inside the label's slot. Until it's measured, the label sits
 * beside the change, and the result is kept for the session, so later screens lay it out on their
 * first frame.
 */
function useLabelPlacement(
  price: string | undefined,
  precision: number,
): { value: boolean; measure: React.ReactNode } {
  const { t } = useTranslation(['asset-detail', 'common']);
  const { width, fontScale } = useWindowDimensions();
  const { formattingLocale: locale, hour12 } = getDeviceSettings();
  const digits = Math.max(1, (price ?? '').split('.')[0]?.replace('-', '').length ?? 1);
  const key = `${fontScale}|${width}|${locale}|${digits}|${precision}`;
  const [measured, setMeasured] = useState<{ key: string; widths: Record<string, number> }>({
    key,
    widths: {},
  });
  const widths = measured.key === key ? measured.widths : {};
  const remembered = placements.get(key);

  const amount = `${'8'.repeat(digits)}${precision > 0 ? `.${'8'.repeat(precision)}` : ''}`;
  // 2026-11-25 12:59 UTC, a Wednesday: wide digits and a long weekday.
  const sample = Date.UTC(2026, 10, 25, 12, 59);
  const labels = [
    ...RANGES.map((range) => t(`common:period.${range}`)),
    ...(['time', 'weekdayTime', 'date', 'monthYear'] as const).map((granularity) =>
      formatChartTime(sample, granularity, { locale, hour12, timeZone: 'UTC' }),
    ),
    `○${NBSP}${t('lastUpdated', { time: formatTime(sample, { locale, hour12, timeZone: 'UTC' }) })}`,
  ];
  const candidates: Record<string, string> = {
    change: changeText(
      {
        change: formatChange(amount, { locale, precision }).text,
        percent: formatPercent('0.8888', { locale }).text,
        tone: 'up',
      },
      locale,
    ),
    fall: changeText(
      {
        change: formatChange(`-${amount}`, { locale, precision }).text,
        percent: formatPercent('-0.8888', { locale }).text,
        tone: 'down',
      },
      locale,
    ),
    ...Object.fromEntries(labels.map((label, index) => [`label${index}`, label])),
  };
  const complete = Object.keys(candidates).every((part) => widths[part] !== undefined);
  const widestLabel = Math.max(
    ...Object.entries(widths)
      .filter(([part]) => part !== 'change' && part !== 'fall')
      .map(([, labelWidth]) => labelWidth),
  );
  const fits = complete
    ? Math.max(widths.change!, widths.fall!) + 8 + widestLabel <= width - 32
    : undefined;
  if (fits !== undefined && remembered !== fits) placements.set(key, fits);
  // Measured once per session for each key; until then, on the change's line, the common case.
  const value = fits ?? remembered ?? true;

  const onLayout = (part: string) => (event: LayoutChangeEvent) => {
    const partWidth = event.nativeEvent.layout.width;
    setMeasured((previous) => ({
      key,
      widths: { ...(previous.key === key ? previous.widths : {}), [part]: partWidth },
    }));
  };
  const measure =
    complete || remembered !== undefined ? null : (
      <View
        style={styles.measure}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {Object.entries(candidates).map(([part, text]) => (
          <Text
            key={part}
            style={part === 'change' ? styles.change : styles.label}
            onLayout={onLayout(part)}
            maxFontSizeMultiplier={TEXT_SCALE_CAP}
            numberOfLines={1}
          >
            {text}
          </Text>
        ))}
      </View>
    );
  return { value, measure };
}

const styles = StyleSheet.create((theme) => ({
  block: { paddingHorizontal: 16 },
  parts: { gap: 2 },
  identity: { ...theme.typography.identity, color: theme.colors.textSecondary },
  name: { fontWeight: '600', color: theme.colors.textPrimary },
  // Two fixed styles rather than a dynamic one, so the price's digit strips keep their style and
  // don't re-render on each step of a scrub.
  price: { ...theme.typography.priceDisplay, color: theme.colors.textPrimary },
  priceStale: { ...theme.typography.priceDisplay, color: theme.colors.stale },
  changeRow: (inline: boolean) => ({
    flexDirection: inline ? 'row' : 'column',
    alignItems: inline ? 'center' : 'flex-start',
    columnGap: 8,
    rowGap: 2,
  }),
  change: theme.typography.changeDetail,
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  label: { ...theme.typography.contextLabel, color: theme.colors.textSecondary, flexShrink: 1 },
  measure: { position: 'absolute', opacity: 0, start: 0, top: 0, alignItems: 'flex-start' },
}));
