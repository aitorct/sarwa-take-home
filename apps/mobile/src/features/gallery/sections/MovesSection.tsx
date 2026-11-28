// The Biggest moves card in its states, on the gallery's market: live leaders, a swap, no rises, no
// falls and both empty, set by hand; the placeholder while loading; stale; three narrower windows
// for its tile layouts; and right to left. It holds no leader, so a swap fades in at once, and it
// shows the two fades side by side, the cross-fade and the fade out then in, for choosing one
// (plan 009, Design › The leader-change fade).
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { MovesPreview } from '@/features/markets';
import { LayoutDirectionProvider } from '@/ui/direction';

import { MOVES_SAMPLES, useGalleryMarket } from '../galleryMarket';
import { Controls, Note, Readout, Section, StateButton } from '../parts';

const ASSETS = MOVES_SAMPLES.map((item) => item.asset);

/** Each state's prices for TSLA, LLY, JPM and XOM, each against a reference of 100. */
const PRICES = {
  live: [103.15, 97.92, 100.6, 99.4],
  swapped: [101.2, 99.1, 104.8, 95.6],
  noRises: [99.2, 97.92, 100, 99.4],
  noFalls: [103.15, 100.4, 100.6, 100],
  bothEmpty: [100, 100, 100, 100],
} as const;

/** Narrower windows than the device's: a 375-point iPhone, a 360 dp phone and a small one. */
const WIDTHS = [375, 360, 320] as const;

export function MovesSection() {
  const { t } = useTranslation('gallery');
  const gallery = useGalleryMarket();
  const [loading, setLoading] = useState(false);
  const [width, setWidth] = useState<number>();
  const [swapped, setSwapped] = useState(false);
  const value = width === undefined ? t('moves.device') : t('moves.points', { value: width });

  const swap = () => {
    gallery.moves(swapped ? PRICES.live : PRICES.swapped);
    setSwapped(!swapped);
  };
  const live = () => {
    gallery.goLive();
    gallery.moves(PRICES.live);
    setSwapped(false);
  };

  return (
    <Section title={t('moves.title')}>
      <Note>{t('moves.note')}</Note>
      <Readout>{t('moves.width', { value })}</Readout>
      <Controls>
        <StateButton label={t('moves.live')} onPress={live} />
        <StateButton label={t('moves.swap')} onPress={swap} />
        <StateButton label={t('moves.noRises')} onPress={() => gallery.moves(PRICES.noRises)} />
        <StateButton label={t('moves.noFalls')} onPress={() => gallery.moves(PRICES.noFalls)} />
        <StateButton label={t('moves.bothEmpty')} onPress={() => gallery.moves(PRICES.bothEmpty)} />
        <StateButton label={t('moves.loading')} onPress={() => setLoading(!loading)} />
        <StateButton label={t('moves.stale')} onPress={gallery.drop} />
      </Controls>
      <Controls>
        <StateButton label={t('moves.device')} onPress={() => setWidth(undefined)} />
        {WIDTHS.map((option) => (
          <StateButton
            key={option}
            label={t('moves.points', { value: option })}
            onPress={() => setWidth(option)}
          />
        ))}
      </Controls>
      {/* The card brings its own margins, so it spans the gallery's padding. */}
      <Readout>{t('moves.crossfade')}</Readout>
      <View style={styles.bleed}>
        <MovesPreview
          assets={ASSETS}
          loading={loading}
          windowWidth={width}
          holdMs={0}
          fade="crossfade"
        />
      </View>
      <Readout>{t('moves.through')}</Readout>
      <View style={styles.bleed}>
        <MovesPreview
          assets={ASSETS}
          loading={loading}
          windowWidth={width}
          holdMs={0}
          fade="through"
        />
      </View>
      <Note>{t('moves.rtl')}</Note>
      <View style={[styles.bleed, styles.rtl]}>
        <LayoutDirectionProvider direction="rtl">
          <MovesPreview assets={ASSETS} loading={loading} windowWidth={width} holdMs={0} />
        </LayoutDirectionProvider>
      </View>
    </Section>
  );
}

const styles = StyleSheet.create((theme) => ({
  bleed: { marginHorizontal: -theme.space[4] },
  rtl: { direction: 'rtl' },
}));
