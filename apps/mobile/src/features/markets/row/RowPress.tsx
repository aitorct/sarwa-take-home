// The row's press handling: a tap opens the stock in the current tab's stack, and press-in
// prefetches its detail and 1D history. The long-press is the recycled-row check's stand-in until
// plan 008 builds the menus: one action on iOS through Link.Menu, a press on Android, both toggling
// the watchlist in development builds only, so the features that ship stay the same on both
// platforms.
import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable } from 'react-native';

import { usePrefetch } from '@/core/api';
import { createLogger } from '@/core/logging';
import { toggleWatched } from '@/features/watchlist';

const log = createLogger('markets');

export function RowPress({ id, children }: { id: string; children: ReactNode }) {
  const { t } = useTranslation('watchlist');
  const prefetch = usePrefetch();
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

  return (
    <Link href={{ pathname: '/asset/[id]', params: { id } }} asChild>
      <Link.Trigger>
        <Pressable onPressIn={onPressIn} onLongPress={onLongPress}>
          {children}
        </Pressable>
      </Link.Trigger>
      {__DEV__ && Platform.OS === 'ios' ? (
        <Link.Menu>
          <Link.MenuAction icon="star" onPress={() => toggleWatched(id)}>
            {t('actions.add')}
          </Link.MenuAction>
        </Link.Menu>
      ) : null}
    </Link>
  );
}
