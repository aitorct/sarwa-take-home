// The row's one accessible element, which also handles its press, as plan 006, Decision 2, places
// it. A tap opens the stock in the current tab's stack, and press-in prefetches its detail and 1D
// history. Screen readers get the name and symbol as the label, the live price and change in words
// as the value, and watching as an action, so the swipe is never the only way
// (docs/design/ux-foundations.md, section 2). The row's parts arrive as children, so a tick
// re-renders this element without re-rendering them.
//
// The long-press is the recycled-row check's stand-in until plan 008 builds the menus: one action
// on iOS through Link.Menu, a press on Android, both toggling the watchlist in development builds
// only, so the features that ship stay the same on both platforms.
import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  View,
  type AccessibilityActionEvent,
} from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { usePrefetch } from '@/core/api';
import { getDeviceSettings } from '@/core/i18n';
import { createLogger } from '@/core/logging';
import { useLiveQuote } from '@/core/realtime';
import { useStale } from '@/core/status';
import { toggleWatched, useIsLeavingRow, useShowsWatched } from '@/features/watchlist';
import { formatPrice } from '@/lib/format';

import { useRemoval } from '../watchlist/removal';
import { useDayPercent } from './dayChange';

const log = createLogger('markets');

// On iOS the highlight waits as long as a tap takes, so a scroll that starts on a row never flashes
// it. Android's ripple handles the same case itself.
const IOS_PRESS_DELAY_MS = 100;

/**
 * The row's spoken value: the price and the change in words, each tone a whole template so word
 * order follows the language, then the watched and stale states when they apply. With no change
 * to report, the price stands alone.
 */
function useSpokenValue(id: string, precision: number): string | undefined {
  const { t } = useTranslation('markets');
  const headline = useLiveQuote(id);
  const percent = useDayPercent(id, { signed: false });
  const watched = useShowsWatched(id);
  const stale = useStale();
  if (!headline || !percent) return undefined;
  const price = formatPrice(headline.price, {
    locale: getDeviceSettings().formattingLocale,
    precision,
  });
  return [
    percent.text ? t(`row.value.${percent.tone}`, { price, percent: percent.text }) : price,
    watched ? t('row.watched') : '',
    stale ? t('row.stale') : '',
  ].join('');
}

export function RowA11y({
  id,
  name,
  symbol,
  precision,
  children,
}: {
  id: string;
  name: string;
  symbol: string;
  precision: number;
  children: ReactNode;
}) {
  const { t } = useTranslation(['markets', 'watchlist']);
  const { theme } = useUnistyles();
  const prefetch = usePrefetch();
  // A leaving row keeps showing as watched and offers no actions until it has gone.
  const watched = useShowsWatched(id);
  const leaving = useIsLeavingRow();
  const value = useSpokenValue(id, precision);

  const onPressIn = () => {
    // Offline, a prefetch fails quietly; the detail screen loads on its own.
    prefetch.detail(id).catch(() => undefined);
    prefetch.history(id, '1D').catch(() => undefined);
  };
  const onLongPress =
    __DEV__ && Platform.OS === 'android'
      ? () => {
          log.info(`Long-press on ${id}`);
          toggleWatched(id);
        }
      : undefined;
  // The screen reader's own feedback confirms the action, so no haptic plays here; the
  // announcement says what changed, since VoiceOver doesn't read the value again after an action.
  const removal = useRemoval();
  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName !== 'toggleWatch' || leaving) return;
    if (removal && watched) removal.remove(id, 'screenReader');
    else toggleWatched(id);
    AccessibilityInfo.announceForAccessibility(
      t(watched ? 'watchlist:announce.removed' : 'watchlist:announce.added'),
    );
  };

  return (
    <Link href={{ pathname: '/asset/[id]', params: { id } }} asChild>
      <Link.Trigger>
        <Pressable
          onPressIn={onPressIn}
          onLongPress={onLongPress}
          unstable_pressDelay={Platform.OS === 'ios' ? IOS_PRESS_DELAY_MS : undefined}
          android_ripple={{ color: `${theme.colors.textPrimary}1A`, foreground: true }}
          accessible
          // A button, as the plan's rows are. Link gives its child the link role, and React
          // Native's role prop wins over accessibilityRole, so the row sets role itself.
          role="button"
          accessibilityLabel={t('markets:row.label', { name, symbol })}
          accessibilityValue={value === undefined ? undefined : { text: value }}
          accessibilityActions={
            leaving
              ? []
              : [
                  {
                    name: 'toggleWatch',
                    label: t(watched ? 'watchlist:actions.remove' : 'watchlist:actions.add'),
                  },
                ]
          }
          onAccessibilityAction={onAccessibilityAction}
        >
          {/* Link's asChild merges the Pressable's style as an object, which drops a style
              function, so the pressed background sits on a view inside it. */}
          {({ pressed }) => <View style={styles.press(pressed)}>{children}</View>}
        </Pressable>
      </Link.Trigger>
      {__DEV__ && Platform.OS === 'ios' ? (
        <Link.Menu>
          <Link.MenuAction icon={watched ? 'star.slash' : 'star'} onPress={() => toggleWatched(id)}>
            {t(watched ? 'watchlist:actions.remove' : 'watchlist:actions.add')}
          </Link.MenuAction>
        </Link.Menu>
      ) : null}
    </Link>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Opaque, so the swipe's action shows only where the row has moved away. iOS highlights a
  // pressed row; Android draws its ripple over it instead.
  press: (pressed: boolean) => ({
    backgroundColor:
      pressed && Platform.OS === 'ios' ? theme.colors.surfacePressed : theme.colors.surface,
  }),
}));
