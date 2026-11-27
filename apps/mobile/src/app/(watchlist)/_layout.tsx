import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useStackScreenOptions } from '@/ui/navigation';

export const unstable_settings = { anchor: 'watchlist' };

export default function WatchlistLayout() {
  const { t } = useTranslation('watchlist');
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen
        name="watchlist"
        options={{ title: t('title'), headerLargeTitleEnabled: true }}
      />
      <Stack.Screen name="asset/[id]" options={{ title: '' }} />
    </Stack>
  );
}
