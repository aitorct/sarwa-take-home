// The rolling-digit number: ticks in each direction, the new place and separator, a scrub release,
// a snapshot, an unchanged price and each formatting locale.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native-unistyles';

import { getDeviceSettings } from '@/core/i18n';
import { formatPrice, formatPriceParts, type FormattingLocale } from '@/lib/format';
import { RollingNumber, type RollMode } from '@/ui/motion';

import { Controls, Section, StateButton } from '../parts';

/** Cents to a decimal string, exactly. */
function price(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

function randomCents(): number {
  return 10000 + Math.floor(Math.random() * 90000);
}

export function RollingNumberSection() {
  const { t } = useTranslation('gallery');
  const [state, setState] = useState<{ cents: number; mode: RollMode; locale: FormattingLocale }>(
    () => ({ cents: 18923, mode: 'none', locale: getDeviceSettings().formattingLocale }),
  );
  const rollTo = (cents: number, mode: RollMode) =>
    setState((current) => ({ ...current, cents, mode }));
  // Shows the first price as a snapshot, then ticks up to the second.
  const rollOver = (from: number, to: number) => {
    rollTo(from, 'none');
    setTimeout(() => rollTo(to, 'up'), 800);
  };
  const options = { locale: state.locale, precision: 2 };

  return (
    <Section title={t('rollingNumber.title')}>
      <RollingNumber
        parts={formatPriceParts(price(state.cents), options)}
        mode={state.mode}
        accessibilityLabel={formatPrice(price(state.cents), options)}
        style={styles.price}
      />
      <Controls>
        <StateButton label={t('rollingNumber.up')} onPress={() => rollTo(state.cents + 1, 'up')} />
        <StateButton
          label={t('rollingNumber.down')}
          onPress={() => rollTo(state.cents - 1, 'down')}
        />
        <StateButton label={t('rollingNumber.thousand')} onPress={() => rollOver(99999, 100001)} />
        <StateButton
          label={t('rollingNumber.tenThousand')}
          onPress={() => rollOver(999999, 1000001)}
        />
        <StateButton
          label={t('rollingNumber.locale')}
          onPress={() =>
            setState((current) => ({
              ...current,
              mode: 'none',
              locale: current.locale === 'en-US' ? 'es-ES' : 'en-US',
            }))
          }
        />
        <StateButton
          label={t('rollingNumber.scrub')}
          onPress={() => rollTo(randomCents(), 'shortest')}
        />
        <StateButton
          label={t('rollingNumber.snapshot')}
          onPress={() => rollTo(randomCents(), 'none')}
        />
        <StateButton label={t('rollingNumber.same')} onPress={() => rollTo(state.cents, 'up')} />
      </Controls>
    </Section>
  );
}

const styles = StyleSheet.create((theme) => ({
  price: { ...theme.typography.priceDisplay, color: theme.colors.textPrimary },
}));
