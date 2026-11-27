// The app's root: two native tabs, each with its own stack, which share the detail route.
// Plan 003, Decision 9, explains the structure.
import { ThemeProvider } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, UnistylesRuntime, useUnistyles } from 'react-native-unistyles';

import { apiConfig } from '@/core/config';
import { createMarket, MarketProvider } from '@/core/market';
import { delay } from '@/ui/motion';
import { useNavigationTheme, useTabBarColors } from '@/ui/navigation';
import { HoldWatched } from '@/features/watchlist';
import { CapsuleSlot } from '@/ui/overlay';

// The market's services: the stream, the prices, the connection's health and the query client.
// Created once, so Fast Refresh keeps it and restarts it rather than opening a second socket.
function newMarket() {
  return createMarket({
    config: apiConfig,
    timings: {
      minDwellMs: delay.capsuleMinDwell,
      liveConfirmMs: delay.liveConfirm,
      refreshNoticeMs: delay.refreshNotice,
    },
  });
}

export default function RootLayout() {
  const { t } = useTranslation(['markets', 'watchlist']);
  const { theme } = useUnistyles();
  const navigationTheme = useNavigationTheme();
  const tabBarColors = useTabBarColors();
  const [market] = useState(newMarket);

  // The window behind every screen matches the theme, so no light frame shows between views.
  useEffect(() => {
    UnistylesRuntime.setRootViewBackgroundColor(theme.colors.bg);
  }, [theme.colors.bg]);

  return (
    <MarketProvider market={market}>
      {/* Watched stocks stay live for the whole session. */}
      <HoldWatched />
      <ThemeProvider value={navigationTheme}>
        {/* Gesture Handler 3 needs one root above every gesture: the rows' swipes. */}
        <GestureHandlerRootView style={styles.root}>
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
          {/* Rendered once over every screen; plan 006 renders the status capsule here. */}
          <CapsuleSlot />
        </GestureHandlerRootView>
        <StatusBar style="auto" />
      </ThemeProvider>
    </MarketProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
