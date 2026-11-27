// The app's root: two native tabs, each with its own stack, which share the detail route.
// Plan 003, Decision 9, explains the structure.
import { ThemeProvider } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { UnistylesRuntime, useUnistyles } from 'react-native-unistyles';

import { SampleCapsule } from '@/features/checks';
import { useNavigationTheme, useTabBarColors } from '@/ui/navigation';
import { CapsuleSlot } from '@/ui/overlay';

export default function RootLayout() {
  const { t } = useTranslation(['markets', 'watchlist']);
  const { theme } = useUnistyles();
  const navigationTheme = useNavigationTheme();
  const tabBarColors = useTabBarColors();

  // The window behind every screen matches the theme, so no light frame shows between views.
  useEffect(() => {
    UnistylesRuntime.setRootViewBackgroundColor(theme.colors.bg);
  }, [theme.colors.bg]);

  return (
    <ThemeProvider value={navigationTheme}>
      {/* Android back from the Watchlist root returns to Stocks, the start destination. */}
      <NativeTabs minimizeBehavior="never" backBehavior="initialRoute" {...tabBarColors}>
        <NativeTabs.Trigger name="(stocks)">
          <NativeTabs.Trigger.Icon sf="chart.line.uptrend.xyaxis" md="show_chart" />
          <NativeTabs.Trigger.Label>{t('markets:title')}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(watchlist)">
          <NativeTabs.Trigger.Icon sf={{ default: 'star', selected: 'star.fill' }} md="star" />
          <NativeTabs.Trigger.Label>{t('watchlist:title')}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
      {/* Rendered once over every screen; plans 005 and 006 put the status capsule here. */}
      <CapsuleSlot>{__DEV__ ? <SampleCapsule /> : null}</CapsuleSlot>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
