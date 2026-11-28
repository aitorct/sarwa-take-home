// The company logo (plan 009, Decision 4) in its states: a mark on white, a brand-color icon and a
// wordmark, a failed load and a stock with no logo, each at the bar's 24 points and the row's 36,
// then at the largest text, right to left, and in the theme the device isn't using.
//
// Two development controls load the logos again from the server (`useLogoReload`): one first
// empties expo-image's caches and forgets the failures, for the whole app; the other only replays
// the network load and its fade. With `DELAY=logos:3000` the empty circles show while the logos
// load, and with `FAIL=logos` the monograms take their place.
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { ScopedTheme, StyleSheet } from 'react-native-unistyles';

import { TITLE_LOGO_SIZE } from '@/features/asset-detail';
import { LayoutDirectionProvider } from '@/ui/direction';
import { AssetLogo } from '@/ui/logo';
import { MONOGRAM_SIZE, ROW_TEXT_SCALE_CAP } from '@/ui/theme';

import { LOGO_SAMPLE_KEYS, useLogoSamples, type LogoSample } from '../logoSamples';
import { Controls, Note, Section, StateButton } from '../parts';
import { useLogoReload } from '../useLogoReload';

export function LogoSection() {
  const { t } = useTranslation('gallery');
  const samples = useLogoSamples();
  const { generation, address, clearAll, replay } = useLogoReload();
  const labels = {
    icon: t('logo.icon'),
    brand: t('logo.brand'),
    wordmark: t('logo.wordmark'),
    failed: t('logo.failed'),
    missing: t('logo.missing'),
  };
  const tiles = LOGO_SAMPLE_KEYS.map((key) => ({
    key,
    label: labels[key],
    sample: { ...samples[key], logoUrl: address(samples[key].logoUrl) },
  }));
  return (
    <Section title={t('logo.title')}>
      <Note>{t('logo.note')}</Note>
      <Controls>
        <StateButton label={t('logo.clear')} onPress={clearAll} />
        <StateButton label={t('logo.replay')} onPress={replay} />
      </Controls>
      <View key={generation} style={styles.groups}>
        <LogoGrid tiles={tiles} scale={1} />
        <Note>{t('logo.largest')}</Note>
        <LogoGrid tiles={tiles} scale={ROW_TEXT_SCALE_CAP} />
        <Note>{t('logo.rtl')}</Note>
        <View style={styles.rtl}>
          <LayoutDirectionProvider direction="rtl">
            <LogoGrid tiles={tiles} scale={1} />
          </LayoutDirectionProvider>
        </View>
        <Note>{t('logo.otherTheme')}</Note>
        {/* Mounted with the generation, so the scoped theme applies to every logo in it. */}
        <ScopedTheme invertedAdaptive>
          <OtherTheme>
            <LogoGrid tiles={tiles} scale={1} />
          </OtherTheme>
        </ScopedTheme>
      </View>
    </Section>
  );
}

type Tile = { key: string; label: string; sample: LogoSample };

/** Each sample at the bar's size and the row's, with its label under them. */
function LogoGrid({ tiles, scale }: { tiles: readonly Tile[]; scale: number }) {
  return (
    <View style={styles.grid}>
      {tiles.map(({ key, label, sample }) => (
        <View key={key} style={styles.tile}>
          <View style={styles.sizes}>
            <AssetLogo {...sample} size={TITLE_LOGO_SIZE} scale={scale} />
            <AssetLogo {...sample} size={MONOGRAM_SIZE} scale={scale} />
          </View>
          <Text style={styles.label} numberOfLines={1}>
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** A card in the scoped theme, so the logos show on that theme's surface. */
function OtherTheme({ children }: { children: ReactNode }) {
  return <View style={styles.otherTheme}>{children}</View>;
}

const styles = StyleSheet.create((theme) => ({
  groups: { gap: theme.space[3] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[4] },
  tile: { alignItems: 'center', gap: theme.space[1] },
  sizes: { flexDirection: 'row', alignItems: 'center', gap: theme.space[2] },
  label: { ...theme.typography.caption, color: theme.colors.textSecondary },
  rtl: { direction: 'rtl' },
  otherTheme: {
    padding: theme.space[4],
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.surface,
  },
}));
