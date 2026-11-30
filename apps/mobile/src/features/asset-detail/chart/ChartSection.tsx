// The chart and its range selector, as one section of the detail screen. It assembles the drawn
// range's series, resamples its body once per change of the history, the tail or the reference,
// prepares each point's text after the commit that draws it, and hands the scrub its frozen values
// (plan 007, Decisions 3 to 8). The chart is still: live ticks move the header, never the line, so
// the chart changes only when 1D gains a 5-minute point or a range refetches.
import type { Range } from '@markets/contracts';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LayoutAnimationConfig,
  ReduceMotion,
} from 'react-native-reanimated';
import type { Gesture } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native-unistyles';

import { useInvalidateHistory } from '@/core/api';
import { getDeviceSettings, useDeviceTimeZone } from '@/core/i18n';
import { useLiveQuote, useQuoteTail } from '@/core/realtime';
import { useStale } from '@/core/status';
import { direction } from '@/lib/decimal';
import { formatPrice } from '@/lib/format';
import { duration, easing } from '@/ui/motion';
import { RangeSelector } from '@/ui/native';
import { SkeletonProvider } from '@/ui/skeleton';

import { useRangeChange } from '../header/rangeChange';
import { useRangeOptions } from '../rangeOptions';
import { useDayRange } from '../stats/dayRange';
import { useChartA11y } from './a11y';
import { ChartPlaceholder } from './ChartPlaceholder';
import { preparePoint, preparePointsInFrames, type PreparedPoint } from './prepare';
import { PriceChart, type ChartLabels } from './PriceChart';
import { keepText, keptBody, keptSeries, keptText } from './kept';
import { extremes, type ChartPoint } from './resample';
import type { ScrubStore } from './scrub';
import type { ChartSeries } from './series';
import type { RangeView } from './useRangeView';

export type ChartSectionProps = {
  id: string;
  precision: number;
  view: RangeView;
  scrub: ScrubStore;
  scrollGesture: ReturnType<typeof Gesture.Native>;
  /** The development-only failure, `?fail=chart`. */
  fail?: boolean;
};

/**
 * A chart that arrives after the screen opened, such as a stock's first history arriving during the
 * push, fades in as its placeholder fades out, rather than appearing in one frame. One the screen
 * opens with is drawn on the first frame and slides in with the screen.
 */
const CHART_IN = FadeIn.duration(duration.standard)
  .easing(easing('fade'))
  .reduceMotion(ReduceMotion.Never);
/** As the chart gives way to its placeholder, offline or after an error, it fades out under it. */
const CHART_OUT = FadeOut.duration(duration.standard)
  .easing(easing('fade'))
  .reduceMotion(ReduceMotion.Never);

/** Whether `?fail=chart` has already failed the chart in this app run. */
let chartFailed = false;

/** Throws the first time it's called in an app run, and once more for React's retry. */
function failChartOnce() {
  if (chartFailed) return;
  queueMicrotask(() => {
    chartFailed = true;
  });
  throw new Error('The chart failed on purpose, through ?fail=chart.');
}

/** Whether a scrub runs, re-rendering only as one starts or ends. */
function useScrubbing(scrub: ScrubStore): boolean {
  return useSyncExternalStore(scrub.subscribe, () => scrub.get() !== null);
}

export function ChartSection({
  id,
  precision,
  view,
  scrub,
  scrollGesture,
  fail,
}: ChartSectionProps) {
  const { t } = useTranslation(['asset-detail', 'common']);
  const { options, label } = useRangeOptions();
  const headline = useLiveQuote(id);
  const tail = useQuoteTail(id);
  const stale = useStale(id);
  const dayRange = useDayRange(id);
  const { formattingLocale: locale, hour12 } = getDeviceSettings();
  const timeZone = useDeviceTimeZone();
  const scrubbing = useScrubbing(scrub);

  const { shown, phase } = view;
  const range = shown?.range;
  const tail1D = range === '1D' ? tail : undefined;
  const referenceTs = headline?.reference24hTs;
  const referencePrice = headline?.reference24h;
  // Only 1D starts at the reference, so the other ranges' series never change with it.
  const reference1DTs = range === '1D' ? referenceTs : undefined;
  const reference1DPrice = range === '1D' ? referencePrice : undefined;

  // The body changes only with the history, the tail or the reference; a new one that lands
  // during a scrub waits for the release, so the line never changes under the finger.
  const computed = useMemo<ChartSeries | undefined>(
    () =>
      shown &&
      keptSeries(
        {
          range: shown.range,
          history: shown.history.points,
          tail: tail1D,
          reference:
            reference1DTs !== undefined && reference1DPrice !== undefined
              ? { reference24h: reference1DPrice, reference24hTs: reference1DTs }
              : undefined,
        },
        id,
      ),
    [shown, tail1D, reference1DTs, reference1DPrice, id],
  );
  const [held, setHeld] = useState<ChartSeries | undefined>(computed);
  if (!scrubbing && held !== computed) setHeld(computed);
  const series = scrubbing ? held : computed;

  const body = useMemo(() => (series ? keptBody(series) : undefined), [series]);
  const end = series?.end;
  const points = useMemo<ChartPoint[] | undefined>(
    () => (body && end ? [...body, end] : undefined),
    [body, end],
  );

  // Each point's text, prepared right after the commit that first draws the body, so it never
  // delays the morph's first frame; the scrub waits for it. A body drawn before keeps its text, so
  // switching back to a range prepares nothing.
  const optionsKey = `${locale}|${hour12}|${timeZone}|${precision}`;
  const [prepared, setPrepared] = useState<{
    body: ChartPoint[];
    key: string;
    points: PreparedPoint[];
  }>();
  const bodyText =
    (prepared?.body === body && prepared?.key === optionsKey ? prepared.points : undefined) ??
    (body ? keptText(body, optionsKey) : undefined);
  const isPrepared = bodyText !== undefined;
  useEffect(() => {
    if (!body || !range || isPrepared) return;
    // From the next frame, after the one that starts the morph, in slices that keep each frame.
    return preparePointsInFrames(body, { range, precision, locale, hour12, timeZone }, (points) => {
      keepText(body, optionsKey, points);
      setPrepared({ body, key: optionsKey, points });
    });
  }, [body, range, optionsKey, isPrepared, precision, locale, hour12, timeZone]);
  const preparedAll = useMemo<PreparedPoint[] | undefined>(() => {
    if (!bodyText || !end || !range || !body?.[0]) return undefined;
    return [
      ...bodyText,
      preparePoint(end, body[0].price, { range, precision, locale, hour12, timeZone }),
    ];
  }, [bodyText, end, range, body, precision, locale, hour12, timeZone]);

  // 1D refetches when its reference moves, when the tail has a gap its history doesn't cover, or
  // when the 24-hour high or low passes the drawn line's while the price has moved off it, so the
  // labels never sit beside a lower peak for long. The triggers join one request.
  const invalidate = useInvalidateHistory();
  const spiked = useMemo(() => {
    if (range !== '1D' || !points || !dayRange || !headline) return false;
    const { high, low } = extremes(points);
    const drawnHigh = points[high]!.price;
    const drawnLow = points[low]!.price;
    return (
      (direction(drawnHigh, dayRange.high) === 'up' && headline.price !== dayRange.high) ||
      (direction(drawnLow, dayRange.low) === 'down' && headline.price !== dayRange.low)
    );
  }, [range, points, dayRange, headline]);
  const previousReference = useRef(referenceTs);
  const heldLine = series?.held === true;
  useEffect(() => {
    const moved =
      previousReference.current !== undefined &&
      referenceTs !== undefined &&
      previousReference.current !== referenceTs;
    previousReference.current = referenceTs;
    if (range === '1D' && (moved || heldLine || spiked)) invalidate(id, '1D');
  }, [range, referenceTs, heldLine, spiked, invalidate, id]);

  // The labels, and the prices the chart's spoken summary reads with them. On 1D they read the
  // tiles' values, so they're equal by construction, and change only when those values do.
  const dayHigh = range === '1D' ? dayRange?.high : undefined;
  const dayLow = range === '1D' ? dayRange?.low : undefined;
  const labels = useMemo<
    (ChartLabels & { highPrice: string; lowPrice: string }) | undefined
  >(() => {
    if (!points || points.length === 0) return undefined;
    const { high, low } = extremes(points);
    const highPrice = dayHigh ?? points[high]!.price;
    const lowPrice = dayLow ?? points[low]!.price;
    const highText = formatPrice(highPrice, { locale, precision });
    const lowText = formatPrice(lowPrice, { locale, precision });
    return {
      high: t('chart.high', { price: highText }),
      low: t('chart.low', { price: lowText }),
      highIndex: high,
      lowIndex: low,
      highPrice: highText,
      lowPrice: lowText,
    };
  }, [points, dayHigh, dayLow, t, locale, precision]);

  // The scrub's callback stays the same across ticks, so the chart's UI-thread reaction that calls
  // it isn't registered again on every tick; it reads the latest prepared values from a ref.
  const latestPrepared = useRef(preparedAll);
  useEffect(() => {
    latestPrepared.current = preparedAll;
  }, [preparedAll]);
  const onScrub = useCallback(
    (index: number | null) => {
      const prepared = latestPrepared.current;
      if (index === null || !prepared) {
        scrub.set(null);
        return;
      }
      // The values freeze as the scrub begins, so a refetch or a new 5-minute point can't change them.
      scrub.set({ index, points: scrub.get()?.points ?? prepared, fromAdjustment: false });
    },
    [scrub],
  );

  // The route error's development-only trigger (plan 007, Decision 18). It fails once per app
  // run, so Try again restores the chart; the flag is set after React's synchronous retry of the
  // failed render, which throws too.
  if (fail && __DEV__) failChartOnce();

  const drawable =
    points && labels && (phase === 'ready' || phase === 'waiting' || phase === 'dimmed');
  // The live price and its change over the drawn range, as the header shows them, for the spoken
  // summary's "now": the chart is still, so its last point can trail the live price.
  const liveChange = useRangeChange({
    id,
    range: range ?? view.selected,
    base: range && range !== '1D' ? shown?.history.points[0]?.price : undefined,
    precision,
  });
  const live =
    headline && liveChange.spokenPercent
      ? {
          price: formatPrice(headline.price, { locale, precision }),
          tone: liveChange.tone,
          spokenPercent: liveChange.spokenPercent,
        }
      : undefined;

  // While a full-strength line is drawn, the chart is one adjustable element; while it's dimmed,
  // one that reads "Loading" (plan 007, Decision 12).
  const a11y = useChartA11y({
    points: phase === 'ready' ? preparedAll : undefined,
    highIndex: labels?.highIndex ?? 0,
    lowIndex: labels?.lowIndex ?? 0,
    highPrice: labels?.highPrice ?? '',
    lowPrice: labels?.lowPrice ?? '',
    period: t(`common:periodSpoken.${range ?? view.selected}`),
    live,
    stale,
    scrub,
  });
  const loading = { accessible: true, accessibilityLabel: t('common:loading') } as const;
  return (
    <View style={styles.section}>
      {/* What the screen opens with shows on its first frame; later changes fade. */}
      <LayoutAnimationConfig skipEntering>
        {drawable ? (
          <Animated.View entering={CHART_IN} exiting={CHART_OUT} {...(a11y ?? loading)}>
            <PriceChart
              points={points}
              rangeKey={range!}
              dataKey={body}
              stale={stale}
              dimmed={phase === 'dimmed'}
              scrubbable={phase === 'ready' && preparedAll !== undefined}
              labels={labels}
              scrub={scrub}
              onScrub={onScrub}
              scrollGesture={scrollGesture}
            />
          </Animated.View>
        ) : (
          // The line shimmers while the range loads, as the screen's other skeletons do, and holds
          // still while the capsule explains an outage or after an error.
          <SkeletonProvider
            state={phase === 'loading' && view.fetching && !stale ? 'running' : 'stopped'}
          >
            <ChartPlaceholder error={phase === 'error'} onRetry={view.retry} />
          </SkeletonProvider>
        )}
      </LayoutAnimationConfig>
      <View style={styles.selector}>
        <RangeSelector<Range>
          options={options}
          selected={view.selected}
          accessibilityLabel={label}
          onChange={view.select}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  selector: { paddingHorizontal: 16 },
});
