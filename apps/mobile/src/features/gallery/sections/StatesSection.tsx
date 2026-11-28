// Screen states: the error and empty views as Stocks shows them, the route error view, and "Fail
// this screen", which throws while rendering, so the route's error boundary shows the real route
// error view; Try again renders the gallery again.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { StateView } from '@/ui/state';

import { Controls, Note, Section, StateButton } from '../parts';

/** Throws while rendering, as a broken component would. */
function Failing(): null {
  throw new Error('The gallery failed this screen on purpose');
}

export function StatesSection() {
  const { t } = useTranslation(['gallery', 'markets', 'common', 'watchlist']);
  const [failing, setFailing] = useState(false);
  // Remounts the empty Watchlist to show its fade; on the gallery's first frame it shows as a cold
  // launch with nothing starred would, with no fade.
  const [emptyRound, setEmptyRound] = useState(0);
  return (
    <Section title={t('gallery:states.title')}>
      <Note>{t('gallery:states.errorView')}</Note>
      <View style={styles.frame}>
        <StateView
          icon="error"
          title={t('markets:states.error.title')}
          body={t('markets:states.error.body')}
          action={{ label: t('common:tryAgain'), onPress: () => {} }}
        />
      </View>
      <Note>{t('gallery:states.emptyView')}</Note>
      <View style={styles.frame}>
        <StateView
          icon="market"
          title={t('markets:states.empty.title')}
          body={t('markets:states.empty.body')}
        />
      </View>
      <Note>{t('gallery:states.emptyWatchlist')}</Note>
      <Controls>
        <StateButton
          label={t('gallery:states.fadeIn')}
          onPress={() => setEmptyRound((round) => round + 1)}
        />
      </Controls>
      <View style={styles.frame}>
        <StateView
          key={emptyRound}
          icon="watchlistEmpty"
          title={t('watchlist:empty.title')}
          body={t('watchlist:empty.body')}
          action={{ label: t('watchlist:empty.action'), onPress: () => {} }}
          entering={emptyRound === 0 ? 'none' : 'fade'}
        />
      </View>
      <Note>{t('gallery:states.routeError')}</Note>
      <View style={styles.frame}>
        <StateView
          icon="error"
          title={t('common:routeError')}
          action={{ label: t('common:tryAgain'), onPress: () => {} }}
        />
      </View>
      <Controls>
        <StateButton label={t('gallery:states.fail')} onPress={() => setFailing(true)} />
      </Controls>
      {failing ? <Failing /> : null}
    </Section>
  );
}

const styles = StyleSheet.create((theme) => ({
  frame: {
    height: 300,
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.bg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.separator,
  },
}));
