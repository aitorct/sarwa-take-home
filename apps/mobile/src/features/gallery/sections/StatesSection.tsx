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
  const { t } = useTranslation(['gallery', 'markets', 'common']);
  const [failing, setFailing] = useState(false);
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
