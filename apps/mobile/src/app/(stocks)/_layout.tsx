import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useStackScreenOptions } from '@/ui/navigation';
import { TabContent } from '@/ui/overlay';

// A cold link to the detail screen opens it over Stocks.
export const unstable_settings = { anchor: 'index' };

export default function StocksLayout() {
  const { t } = useTranslation('markets');
  const screenOptions = useStackScreenOptions();
  return (
    <TabContent>
      <Stack screenOptions={screenOptions}>
        <Stack.Screen name="index" options={{ title: t('title'), headerLargeTitleEnabled: true }} />
        {/* The detail screen sets its title, the symbol, once the stock is known. */}
        <Stack.Screen name="asset/[id]" options={{ title: '' }} />
        {/* The component gallery exists in development builds only. Elsewhere a link to it opens
            this stack's anchor, Stocks, without adding a screen. */}
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="gallery" />
        </Stack.Protected>
      </Stack>
    </TabContent>
  );
}
