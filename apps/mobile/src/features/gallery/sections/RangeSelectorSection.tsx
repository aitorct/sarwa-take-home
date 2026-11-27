// The range selector with its six ranges, labeled from the detail screen's catalogs.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { RangeSelector } from '@/ui/native';

import { Note, Section } from '../parts';

const RANGES = [
  ['1D', 'day', 1],
  ['1W', 'week', 1],
  ['1M', 'month', 1],
  ['3M', 'month', 3],
  ['1Y', 'year', 1],
  ['5Y', 'year', 5],
] as const;

type RangeKey = (typeof RANGES)[number][0];

export function RangeSelectorSection() {
  const { t } = useTranslation('gallery');
  const { t: tRange } = useTranslation('asset-detail');
  const [range, setRange] = useState<RangeKey>('1D');
  const label = tRange('range.label');
  const options = RANGES.map(([key, unit, count]) => ({
    key,
    label: tRange(`range.short.${key}`),
    spokenLabel: tRange(`range.spoken.${unit}`, { count }),
  }));
  const selectedLabel = options.find((option) => option.key === range)?.spokenLabel ?? '';

  return (
    <Section title={t('rangeSelector.title')}>
      <RangeSelector
        options={options}
        selected={range}
        accessibilityLabel={label}
        onChange={setRange}
      />
      <Note>{t('rangeSelector.selected', { value: selectedLabel })}</Note>
    </Section>
  );
}
