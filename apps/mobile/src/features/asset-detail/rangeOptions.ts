// The chart's six ranges with their visible and spoken labels, from this feature's catalogs.
// The detail screen and the component gallery share them.
import { useTranslation } from 'react-i18next';

export const RANGES = ['1D', '1W', '1M', '3M', '1Y', '5Y'] as const;
export type RangeKey = (typeof RANGES)[number];

// Each range's spoken unit and count, such as "3 months".
const SPOKEN = {
  '1D': ['day', 1],
  '1W': ['week', 1],
  '1M': ['month', 1],
  '3M': ['month', 3],
  '1Y': ['year', 1],
  '5Y': ['year', 5],
} as const satisfies Record<RangeKey, readonly [string, number]>;

/** The range selector's options, and its label for screen readers, in the app's language. */
export function useRangeOptions() {
  const { t } = useTranslation('asset-detail');
  const options = RANGES.map((key) => {
    const [unit, count] = SPOKEN[key];
    return {
      key,
      label: t(`range.short.${key}`),
      spokenLabel: t(`range.spoken.${unit}`, { count }),
    };
  });
  return { options, label: t('range.label') };
}
