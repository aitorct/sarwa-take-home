// The gallery's bar title screen: the detail screen's title options (plan 009, Decision 6) in a
// real navigation bar, with a control for each logo state and a cold link's empty title. Like the
// detail screen, it starts with an empty native title, which Android keeps. The largest text and a
// theme switch come from the device: change them with the title shown.
import { Stack } from 'expo-router';
import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { titleOptions } from '@/features/asset-detail';
import { clearLogoCaches, clearLogoMemoryCache, resetFailedLogos } from '@/ui/logo';

import { LOGO_SAMPLE_KEYS, useLogoSamples, type LogoSampleKey } from './logoSamples';
import { Controls, Note, Readout, Section, StateButton } from './parts';

type BarState = LogoSampleKey | 'cold';

export function BarTitleScreen() {
  const { t } = useTranslation('gallery');
  const samples = useLogoSamples();
  const [state, setState] = useState<BarState>('icon');
  // A new generation mounts the title again, after a control empties a cache.
  const [generation, setGeneration] = useState(0);
  const reload = () => setGeneration((value) => value + 1);

  const sample = state === 'cold' ? undefined : samples[state];
  const options = titleOptions({
    id: sample?.id ?? 'GALLERY-COLD',
    symbol: sample?.symbol,
    logoUrl: sample?.logoUrl,
  });
  const title = options.headerTitle;
  const labels: Record<BarState, string> = {
    icon: t('logo.icon'),
    brand: t('logo.brand'),
    wordmark: t('logo.wordmark'),
    failed: t('logo.failed'),
    missing: t('logo.missing'),
    cold: t('barTitle.cold'),
  };
  const states: readonly BarState[] = [...LOGO_SAMPLE_KEYS, 'cold'];

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.screen}
      contentContainerStyle={styles.content}
    >
      <Stack.Screen
        options={{
          ...options,
          headerTitle: title && (() => <Fragment key={generation}>{title()}</Fragment>),
        }}
      />
      <Section title={t('barTitle.title')}>
        <Note>{t('barTitle.screenNote')}</Note>
        <Readout>{t('barTitle.showing', { value: labels[state] })}</Readout>
        <Controls>
          {states.map((option) => (
            <StateButton key={option} label={labels[option]} onPress={() => setState(option)} />
          ))}
        </Controls>
        <Controls>
          <StateButton
            label={t('logo.clear')}
            onPress={() => {
              resetFailedLogos();
              void clearLogoCaches().then(reload);
            }}
          />
          <StateButton
            label={t('logo.replay')}
            onPress={() => void clearLogoMemoryCache().then(reload)}
          />
        </Controls>
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: theme.space[4], paddingBottom: theme.space[8], gap: theme.space[8] },
}));
