// The Watchlist's removal on five sample rows, through the Watchlist's own list, so its slide, its
// collapse, the only row's fade into the empty state and rapid removals can be checked without
// touching the real watchlist: the rows' ids are ones the app's watchlist never holds, so a
// swipe's removal from it changes nothing there, and the section's own removal takes the menu's
// and the screen reader's. "Remove" buttons start a removal as they do, sliding the row out from
// rest.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { RemovalContext, WatchlistList, type LeavingPhase, type Removal } from '@/features/markets';
import { LayoutDirectionProvider } from '@/ui/direction';
import { duration } from '@/ui/motion';
import { StateView } from '@/ui/state';

import { WATCHLIST_SAMPLES } from '../galleryMarket';
import { Controls, Note, Section, StateButton } from '../parts';

const ASSETS = WATCHLIST_SAMPLES.map((item) => item.asset);
const IDS = ASSETS.map((asset) => asset.id);

function GalleryWatchlist({ rtl = false }: { rtl?: boolean }) {
  const { t } = useTranslation(['gallery', 'watchlist']);
  const [ids, setIds] = useState<readonly string[]>(IDS);
  const [leaving, setLeaving] = useState<ReadonlyMap<string, LeavingPhase>>(new Map());
  const [round, setRound] = useState(0);

  const set = (id: string, phase: LeavingPhase | undefined) =>
    setLeaving((current) => {
      const next = new Map(current);
      if (phase) next.set(id, phase);
      else next.delete(id);
      return next;
    });
  const gone = (id: string) => {
    setIds((current) => current.filter((item) => item !== id));
    set(id, undefined);
  };
  // As the menu and the screen reader do: the row slides out from rest, then its slot closes.
  const remove = (pick: (shown: readonly string[]) => string | undefined) => {
    const staying = ids.filter((id) => !leaving.has(id));
    const id = pick(staying);
    if (id) set(id, 'exiting');
  };
  const restore = () => {
    setIds(IDS);
    setLeaving(new Map());
    setRound((count) => count + 1);
  };

  // The menu and the screen reader remove through this, never through the real watchlist.
  const removal: Removal = { remove: (id) => set(id, 'exiting') };

  const assets = ASSETS.filter((asset) => ids.includes(asset.id));
  const staying = assets.filter((asset) => !leaving.has(asset.id)).length;
  return (
    <>
      <Controls>
        <StateButton label={t('gallery:watchlist.first')} onPress={() => remove((s) => s[0])} />
        <StateButton
          label={t('gallery:watchlist.middle')}
          onPress={() => remove((s) => s[Math.floor(s.length / 2)])}
        />
        <StateButton label={t('gallery:watchlist.last')} onPress={() => remove((s) => s.at(-1))} />
        <StateButton
          label={t('gallery:watchlist.two')}
          onPress={() => {
            remove((s) => s[0]);
            setTimeout(() => remove((s) => s[1]), duration.fast);
          }}
        />
        <StateButton label={t('gallery:watchlist.restore')} onPress={restore} />
      </Controls>
      <RemovalContext value={removal}>
        <View style={[styles.frame, rtl && styles.rtl]}>
          <WatchlistList
            key={round}
            assets={assets}
            placeholders={0}
            market={ASSETS}
            leaving={leaving}
            emptyView={
              staying === 0 ? (
                <StateView
                  icon="watchlistEmpty"
                  title={t('watchlist:empty.title')}
                  body={t('watchlist:empty.body')}
                  fadeDelayMs={assets.length > 0 ? duration.fast : 0}
                />
              ) : undefined
            }
            shimmer="stopped"
            refreshing={false}
            focused
            onLeave={(id) => set(id, 'sliding')}
            onClosed={gone}
          />
        </View>
      </RemovalContext>
    </>
  );
}

export function WatchlistSection() {
  const { t } = useTranslation('gallery');
  return (
    <Section title={t('watchlist.title')}>
      <Note>{t('watchlist.note')}</Note>
      <View style={styles.bleed}>
        <GalleryWatchlist />
      </View>
      <Note>{t('watchlist.rtl')}</Note>
      <View style={styles.bleed}>
        <LayoutDirectionProvider direction="rtl">
          <GalleryWatchlist rtl />
        </LayoutDirectionProvider>
      </View>
    </Section>
  );
}

const styles = StyleSheet.create((theme) => ({
  bleed: { marginHorizontal: -theme.space[4] },
  // Five rows and the spacer's room; the list scrolls inside it.
  frame: { height: 5 * theme.size.rowMinHeight + theme.space[4] * 2 },
  rtl: { direction: 'rtl' },
}));
