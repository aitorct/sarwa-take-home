// The rolling-digit number: ticks in each direction, the new place and separator, a scrub release,
// a snapshot, an unchanged price and each formatting locale.
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native-unistyles';

import { getDeviceSettings } from '@/core/i18n';
import { formatPrice, formatPriceParts, type FormattingLocale } from '@/lib/format';
import { RollingNumber, type RollMode } from '@/ui/motion';

import { Controls, Section, StateButton } from '../parts';

/** Whole cents, never below zero, to a decimal string, exactly. Plan 005 brings big.js. */
function price(cents: number): string {
  const whole = Math.max(0, cents);
  return `${Math.floor(whole / 100)}.${String(whole % 100).padStart(2, '0')}`;
}

function randomCents(): number {
  return 10000 + Math.floor(Math.random() * 90000);
}

export function RollingNumberSection() {
  const { t } = useTranslation('gallery');
  const [state, setState] = useState<{ cents: number; mode: RollMode; locale: FormattingLocale }>(
    () => ({ cents: 18923, mode: 'none', locale: getDeviceSettings().formattingLocale }),
  );
  // The pending second step of a roll-over, cleared by any newer state and on unmount.
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelPending = () => {
    if (pending.current !== null) clearTimeout(pending.current);
    pending.current = null;
  };
  useEffect(() => cancelPending, []);

  const show = (update: (current: typeof state) => typeof state) => {
    cancelPending();
    setState(update);
  };
  const rollTo = (cents: number, mode: RollMode) =>
    show((current) => ({ ...current, cents: Math.max(0, cents), mode }));
  // Shows the first price as a snapshot, then ticks up to the second.
  const rollOver = (from: number, to: number) => {
    rollTo(from, 'none');
    pending.current = setTimeout(() => {
      pending.current = null;
      setState((current) => ({ ...current, cents: to, mode: 'up' }));
    }, 800);
  };
  const options = { locale: state.locale, precision: 2 };
  const rollOverLabel = (from: number, to: number) =>
    t('rollingNumber.rollOver', {
      from: formatPrice(price(from), options),
      to: formatPrice(price(to), options),
    });
  const thousandLabel = rollOverLabel(99999, 100001);
  const tenThousandLabel = rollOverLabel(999999, 1000001);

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
        <StateButton label={thousandLabel} onPress={() => rollOver(99999, 100001)} />
        <StateButton label={tenThousandLabel} onPress={() => rollOver(999999, 1000001)} />
        <StateButton
          label={t('rollingNumber.locale')}
          onPress={() =>
            show((current) => ({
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
