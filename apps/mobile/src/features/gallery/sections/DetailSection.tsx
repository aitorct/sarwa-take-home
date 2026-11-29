// The detail screen's parts in their states (plan 007): the chart, with controls that switch its
// range to show the morph, replace its data to show the cross-fade, and mark it stale or dimmed;
// the chart's placeholder; the price header with a scrubbed point and "—"; the stat tiles; the
// header star; the skeleton; and About, with the description in the app's language, the English
// fallback the server sends when it has no translation, loading and failed (record 0015). They run
// on the gallery's market, whose AAPL quote they read, so the Prices section's drop makes them
// stale.
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { getDeviceSettings } from '@/core/i18n';
import {
  About,
  CHART_POINTS,
  ChartPlaceholder,
  DetailSkeleton,
  extremes,
  preparePoints,
  PriceChart,
  PriceHeader,
  resample,
  StatTiles,
  useScrubStore,
  type ChartPoint,
} from '@/features/asset-detail';
import { HeaderStar } from '@/features/watchlist';

import { ROW_SAMPLES } from '../galleryMarket';
import { Controls, Note, Section, StateButton } from '../parts';

const HOUR = 3_600_000;
const APPLE = ROW_SAMPLES.up;

/** A seeded wave of 240 points from `from` to `to`, a stand-in for a range's history. */
function wave(from: number, to: number, seed: number): ChartPoint[] {
  const start = Date.now() - 24 * HOUR;
  const raw = Array.from({ length: 300 }, (_, index) => {
    const along = index / 299;
    const value =
      from + (to - from) * along + Math.sin(index / (6 + seed)) * 1.2 + Math.sin(index / 37) * 0.8;
    const price = value.toFixed(2);
    return { ts: start + index * 5 * 60_000, price, value: Number(price) };
  });
  return resample(raw, CHART_POINTS);
}

const RANGES = [wave(187.5, 189.23, 1), wave(195, 189.23, 3)] as const;

type AboutState = 'translated' | 'fallback' | 'loading' | 'failed';
const ABOUT_STATES = ['translated', 'fallback', 'loading', 'failed'] as const;
const ABOUT_LABELS = {
  translated: 'detail.aboutTranslated',
  fallback: 'detail.aboutFallback',
  loading: 'detail.aboutLoading',
  failed: 'detail.aboutFailed',
} as const satisfies Record<AboutState, string>;

export function DetailSection() {
  const { t, i18n } = useTranslation(['gallery', 'asset-detail']);
  const scrub = useScrubStore();
  const [range, setRange] = useState(0);
  const [generation, setGeneration] = useState(0);
  const [stale, setStale] = useState(false);
  const [dimmed, setDimmed] = useState(false);
  const [dash, setDash] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [about, setAbout] = useState<AboutState>('translated');

  const points = useMemo(
    () => (generation === 0 ? RANGES[range]! : wave(187.5 + generation, 189.23, generation + 5)),
    [range, generation],
  );
  const { high, low } = extremes(points);
  const { formattingLocale: locale, hour12, language } = getDeviceSettings();
  // The sample as the server sends it: in the app's language, or in English as its fallback.
  const aboutSample =
    about === 'translated'
      ? { description: t('detail.aboutSample'), language }
      : about === 'fallback'
        ? { description: i18n.getFixedT('en', 'gallery')('detail.aboutSample'), language: 'en' }
        : { description: undefined, language: undefined };
  const prepared = useMemo(
    () => preparePoints(points, { range: '1D', precision: 2, locale, hour12, timeZone: undefined }),
    [points, locale, hour12],
  );
  const labels = {
    high: t('asset-detail:chart.high', { price: prepared[high]?.price ?? '' }),
    low: t('asset-detail:chart.low', { price: prepared[low]?.price ?? '' }),
    highIndex: high,
    lowIndex: low,
  };

  const scrubTo = () => {
    const index = Math.round(points.length * 0.4);
    const { xs, ys } = scrub.positions.get();
    scrub.x.set(xs[index] ?? 0);
    scrub.y.set(ys[index] ?? 0);
    scrub.visible.set(1);
    scrub.set({ index, points: prepared, fromAdjustment: true });
  };
  const release = () => {
    scrub.visible.set(0);
    scrub.set(null);
  };

  return (
    <>
      <Section title={t('detail.header')}>
        <View style={styles.bleed}>
          <PriceHeader
            asset={{
              id: APPLE.asset.id,
              name: APPLE.asset.name,
              sector: t('asset-detail:sector.technology'),
              precision: 2,
            }}
            range="1D"
            base={undefined}
            unavailable={dash}
            scrub={scrub}
          />
        </View>
        <Controls>
          <StateButton label={t('detail.scrub')} onPress={scrubTo} />
          <StateButton label={t('detail.release')} onPress={release} />
          <StateButton
            label={t(dash ? 'detail.value' : 'detail.dash')}
            onPress={() => setDash(!dash)}
          />
        </Controls>
      </Section>
      <Section title={t('detail.chart')}>
        <View style={styles.bleed}>
          <PriceChart
            points={points}
            rangeKey={String(range)}
            dataKey={points}
            stale={stale}
            dimmed={dimmed}
            scrubbable={!dimmed}
            labels={labels}
            scrub={scrub}
            onScrub={(index) =>
              scrub.set(index === null ? null : { index, points: prepared, fromAdjustment: false })
            }
          />
        </View>
        <Controls>
          <StateButton label={t('detail.switchRange')} onPress={() => setRange(1 - range)} />
          <StateButton label={t('detail.newData')} onPress={() => setGeneration(generation + 1)} />
          <StateButton
            label={t(stale ? 'detail.live' : 'detail.stale')}
            onPress={() => setStale(!stale)}
          />
          <StateButton
            label={t(dimmed ? 'detail.undim' : 'detail.dim')}
            onPress={() => setDimmed(!dimmed)}
          />
        </Controls>
      </Section>
      <Section title={t('detail.placeholder')}>
        <View style={styles.bleed}>
          <ChartPlaceholder error={false} onRetry={() => undefined} />
          <ChartPlaceholder error onRetry={() => undefined} />
        </View>
      </Section>
      <Section title={t('detail.tiles')}>
        <View style={styles.bleed}>
          <StatTiles id={APPLE.asset.id} precision={2} marketCap={APPLE.asset.marketCap} />
        </View>
        <Note>{t('detail.tilesNote')}</Note>
      </Section>
      <Section title={t('detail.star')}>
        {/* On iOS the star is the system's bar button, which lives only in the navigation bar. */}
        {Platform.OS === 'ios' ? (
          <Note>{t('detail.starNote')}</Note>
        ) : (
          <HeaderStar id={APPLE.asset.id} name={APPLE.asset.name} />
        )}
      </Section>
      <Section title={t('detail.about')}>
        <View style={styles.bleed}>
          <About
            description={aboutSample.description}
            language={aboutSample.language}
            failed={about === 'failed'}
            fetching={about === 'loading'}
            onRetry={() => setAbout('translated')}
          />
        </View>
        <Controls>
          {ABOUT_STATES.map((state) => (
            <StateButton
              key={state}
              label={t(ABOUT_LABELS[state])}
              onPress={() => setAbout(state)}
            />
          ))}
        </Controls>
        <Note>{t('detail.aboutNote')}</Note>
      </Section>
      <Section title={t('detail.skeleton')}>
        <View style={styles.bleed}>
          <DetailSkeleton fetching={fetching} />
        </View>
        <Controls>
          <StateButton
            label={t(fetching ? 'detail.waiting' : 'detail.fetching')}
            onPress={() => setFetching(!fetching)}
          />
        </Controls>
      </Section>
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  // The detail screen's parts are full-bleed, so they reach past the gallery's margins.
  bleed: { marginHorizontal: -theme.space[4] },
}));
