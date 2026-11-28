// The chart for screen readers, as plan 007, Decision 12, describes: one adjustable element whose
// value sums the range up, with the live price the header shows, and whose increments step through
// 12 points that include the high, the low and the latest point, scrubbing the header as a finger
// would, with no animation or haptic. React Native reports no event when accessibility focus leaves
// an element, so the header returns to live 3 seconds after the last adjustment, and at once when
// the adjustment reaches the latest point.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AccessibilityActionEvent } from 'react-native';

import type { Tone } from '@/lib/format';

import { pickIndices } from './resample';
import type { PreparedPoint } from './prepare';
import type { ScrubStore } from './scrub';

/** How many points a screen reader's adjustments step through. */
export const ADJUSTABLE_STEPS = 12;
/** How long the header stays on an adjusted point before it returns to live. */
export const ADJUSTMENT_HOLD_MS = 3000;

export type ChartA11yInput = {
  points: readonly PreparedPoint[] | undefined;
  highIndex: number;
  lowIndex: number;
  /** The high and low the labels show, so the summary agrees with them and with the tiles. */
  highPrice: string;
  lowPrice: string;
  /** The spoken period, such as "past 24 hours". */
  period: string;
  /**
   * The live price and its change over the range, as the header shows them. The chart is still, so
   * its last point can trail the live price by up to a step; the summary's "now" reads the header's.
   */
  live: { price: string; tone: Tone; spokenPercent: string } | undefined;
  stale: boolean;
  scrub: ScrubStore;
};

export type ChartA11yProps = {
  accessible: true;
  accessibilityRole: 'adjustable';
  accessibilityLabel: string;
  accessibilityValue: { text: string };
  accessibilityActions: { name: 'increment' | 'decrement' }[];
  onAccessibilityAction: (event: AccessibilityActionEvent) => void;
};

/** The range's summary with the stale suffix before its closing period, if it has one. */
function summary(text: string, suffix: string): string {
  return suffix ? `${text.replace(/\.$/, '')}${suffix}.` : text;
}

/** The step indices into the chart's points: evenly spaced, with the high, the low and the end. */
export function adjustableSteps(length: number, highIndex: number, lowIndex: number): number[] {
  return pickIndices(length, ADJUSTABLE_STEPS, [highIndex, lowIndex]);
}

/** The chart's accessibility props, or undefined until its points are prepared. */
export function useChartA11y({
  points,
  highIndex,
  lowIndex,
  highPrice,
  lowPrice,
  period,
  live,
  stale,
  scrub,
}: ChartA11yInput): ChartA11yProps | undefined {
  const { t } = useTranslation('asset-detail');
  // The step the screen reader is on, or null while the header shows the live price.
  const [step, setStep] = useState<number | null>(null);
  // Counts adjustments, so one that stays on the same step, at either end, still restarts the hold.
  const [adjustments, setAdjustments] = useState(0);
  const steps = points ? adjustableSteps(points.length, highIndex, lowIndex) : [];

  // Back to live 3 seconds after the last adjustment.
  useEffect(() => {
    if (step === null) return;
    const timer = setTimeout(() => {
      setStep(null);
      scrub.visible.set(0);
      scrub.set(null);
    }, ADJUSTMENT_HOLD_MS);
    return () => clearTimeout(timer);
  }, [step, adjustments, scrub]);

  if (!points || points.length === 0) return undefined;
  const first = points[0]!;
  const last = points[points.length - 1]!;
  const suffix = stale ? t('header.stale') : '';
  const direction = (point: Pick<PreparedPoint, 'tone' | 'spokenPercent'>) =>
    t(`header.direction.${point.tone}`, { percent: point.spokenPercent });

  const at = step === null ? undefined : steps[step];
  const adjusted = at === undefined ? undefined : points[at];
  const value = adjusted
    ? t('chart.step', {
        time: adjusted.time,
        price: adjusted.price,
        direction: direction(adjusted),
      }) + (at === highIndex ? t('chart.stepHigh') : at === lowIndex ? t('chart.stepLow') : '')
    : summary(
        t('chart.value', {
          start: first.price,
          now: live?.price ?? last.price,
          direction: live ? direction(live) : direction(last),
          low: lowPrice,
          high: highPrice,
        }),
        suffix,
      );

  const moveTo = (next: number) => {
    const index = steps[next];
    if (index === undefined) return;
    // The last step is the chart's latest point, so reaching it returns the header to live.
    if (next === steps.length - 1) {
      setStep(null);
      scrub.visible.set(0);
      scrub.set(null);
      return;
    }
    const { xs, ys } = scrub.positions.get();
    scrub.x.set(xs[index] ?? 0);
    scrub.y.set(ys[index] ?? 0);
    // No animation and no haptic: the cursor appears at once, and the gesture's reaction, which
    // plays the haptics, never runs.
    scrub.visible.set(1);
    scrub.set({ index, points: scrub.get()?.points ?? points, fromAdjustment: true });
    setStep(next);
    setAdjustments((count) => count + 1);
  };

  const current = step ?? steps.length - 1;
  return {
    accessible: true,
    accessibilityRole: 'adjustable',
    accessibilityLabel: t('chart.label', { period }),
    accessibilityValue: { text: value },
    accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
    onAccessibilityAction: (event) => {
      if (event.nativeEvent.actionName === 'increment')
        moveTo(Math.min(current + 1, steps.length - 1));
      if (event.nativeEvent.actionName === 'decrement') moveTo(Math.max(current - 1, 0));
    },
  };
}
