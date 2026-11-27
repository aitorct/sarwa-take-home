import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useStackScreenOptions } from '@/ui/navigation';

// A cold link to the detail screen opens it over Stocks.
export const unstable_settings = { anchor: 'index' };

export default function StocksLayout() {
  const { t } = useTranslation('markets');
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: t('title'), headerLargeTitleEnabled: true }} />
      {/* The detail title stays empty until plan 007 shows the symbol. */}
      <Stack.Screen name="asset/[id]" options={{ title: '' }} />
    </Stack>
  );
}
