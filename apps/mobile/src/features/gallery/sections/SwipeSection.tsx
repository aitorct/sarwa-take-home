// The swipe in each variant, on rows of its own so the real watchlist stays as it is: `return`
// toggles between Watch and Unwatch and springs home, and `remove` slides the row out. The log
// lists every haptic played while the gallery shows, which is how the iOS simulator's haptics are
// checked: one threshold tick per arm and per disarm, and one toggle per commit.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { SwipeRow, type SwipeAction } from '@/ui/gestures';
import { onFeedbackPlayed, type PlayedFeedback } from '@/ui/motion';

import { Controls, Note, Readout, Section, StateButton } from '../parts';

const SYMBOL = 'AAPL';
const LOG_LENGTH = 8;

type Entry = PlayedFeedback & { at: number };

function useHapticLog() {
  const [log, setLog] = useState<Entry[]>([]);
  useEffect(() => {
    onFeedbackPlayed((played) =>
      setLog((entries) => [{ ...played, at: Date.now() }, ...entries].slice(0, LOG_LENGTH)),
    );
    return () => onFeedbackPlayed();
  }, []);
  return { log, clear: () => setLog([]) };
}

function RowBody({ label }: { label: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowText}>{label}</Text>
    </View>
  );
}

export function SwipeSection() {
  const { t } = useTranslation(['gallery', 'watchlist']);
  const [watched, setWatched] = useState(false);
  const [removed, setRemoved] = useState(false);
  const { log, clear } = useHapticLog();

  const toggle: SwipeAction = watched
    ? {
        key: 'unwatch',
        label: t('watchlist:swipe.unwatch'),
        icon: 'unwatch',
        feedback: 'toggleOff',
      }
    : { key: 'watch', label: t('watchlist:swipe.watch'), icon: 'watch', feedback: 'toggleOn' };
  const remove: SwipeAction = {
    key: 'remove',
    label: t('watchlist:swipe.remove'),
    icon: 'unwatch',
    feedback: 'toggleOff',
  };
  // Minutes, seconds and milliseconds, in UTC, as the Live data log shows them.
  const time = (at: number) => new Date(at).toISOString().slice(14, 23);

  return (
    <Section title={t('gallery:swipe.title')}>
      <Note>{t('gallery:swipe.returnRow')}</Note>
      <View style={styles.card}>
        <SwipeRow resetKey="gallery-return" action={toggle} onCommit={() => setWatched((w) => !w)}>
          <RowBody
            label={t(watched ? 'gallery:swipe.watched' : 'gallery:swipe.notWatched', {
              symbol: SYMBOL,
            })}
          />
        </SwipeRow>
      </View>
      <Note>{t('gallery:swipe.removeRow')}</Note>
      {removed ? (
        <Controls>
          <StateButton label={t('gallery:swipe.restore')} onPress={() => setRemoved(false)} />
        </Controls>
      ) : (
        <View style={styles.card}>
          <SwipeRow
            resetKey="gallery-remove"
            action={remove}
            variant="remove"
            onCommit={() => {}}
            onExited={() => setRemoved(true)}
          >
            <RowBody label={t('gallery:swipe.watched', { symbol: SYMBOL })} />
          </SwipeRow>
        </View>
      )}
      <Note>{t('gallery:swipe.log')}</Note>
      {log.length === 0 ? <Note>{t('gallery:swipe.logEmpty')}</Note> : null}
      {log.map((entry) => (
        <Readout key={`${entry.at}-${entry.name}`}>
          {t('gallery:swipe.logEntry', {
            time: time(entry.at),
            name: entry.name,
            preset: entry.preset,
          })}
        </Readout>
      ))}
      <Controls>
        <StateButton label={t('gallery:swipe.clear')} onPress={clear} />
      </Controls>
    </Section>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: { borderRadius: theme.radius.card, overflow: 'hidden' },
  row: {
    minHeight: theme.size.rowMinHeight,
    justifyContent: 'center',
    paddingHorizontal: theme.space[4],
    backgroundColor: theme.colors.surface,
  },
  rowText: { ...theme.typography.rowSymbol, color: theme.colors.textPrimary },
}));
