// The range selector with its six ranges, labeled as the detail screen labels them.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useRangeOptions, type RangeKey } from '@/features/asset-detail';
import { RangeSelector } from '@/ui/native';

import { Note, Section } from '../parts';

export function RangeSelectorSection() {
  const { t } = useTranslation('gallery');
  const { options, label } = useRangeOptions();
  const [range, setRange] = useState<RangeKey>('1D');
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
