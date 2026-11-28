// The change the header shows for a range, as plan 007, Decision 9, describes: on 1D, the 24-hour
// change from `useDayChange`, the row's own hook, so the header always matches the row; on other
// ranges, the live price against the range's first point. The tone comes from the formatted
// percent, so "+$0.01 (0.00%)" is neutral.
import type { Range } from '@markets/contracts';

import { getDeviceSettings } from '@/core/i18n';
import { useDayChange, useLiveQuote } from '@/core/realtime';
import { change as changeOf, changeRatio } from '@/lib/decimal';
import { formatChange, formatPercent, formatPrice, type Tone } from '@/lib/format';

export type RangeChange = Readonly<{
  /** The change with its sign, such as "+$2.31", or "" before a quote. */
  change: string;
  /** The percent with its sign, such as "+1.25%", or "" with no reference. */
  percent: string;
  /** The change without its sign and the percent without its sign, for spoken text. */
  spokenChange: string;
  spokenPercent: string;
  tone: Tone;
}>;

const NONE: RangeChange = {
  change: '',
  percent: '',
  spokenChange: '',
  spokenPercent: '',
  tone: 'neutral',
};

/** Formats a change from its exact amount and ratio. */
export function describeChange(
  amount: string,
  ratio: string | undefined,
  precision: number,
): RangeChange {
  const locale = getDeviceSettings().formattingLocale;
  const percent = ratio === undefined ? undefined : formatPercent(ratio, { locale });
  return {
    change: formatChange(amount, { locale, precision }).text,
    percent: percent?.text ?? '',
    spokenChange: formatPrice(amount.replace(/^-/, ''), { locale, precision }),
    spokenPercent: ratio === undefined ? '' : formatPercent(ratio, { locale, signed: false }).text,
    tone: percent?.tone ?? 'neutral',
  };
}

export function useRangeChange({
  id,
  range,
  base,
  precision,
}: {
  id: string;
  range: Range;
  /** The range's first price, for every range but 1D. */
  base: string | undefined;
  precision: number;
}): RangeChange {
  const headline = useLiveQuote(id);
  const day = useDayChange(id);
  if (range === '1D') return day ? describeChange(day.change, day.ratio, precision) : NONE;
  if (!headline || base === undefined) return NONE;
  return describeChange(
    changeOf(headline.price, base),
    changeRatio(headline.price, base),
    precision,
  );
}
