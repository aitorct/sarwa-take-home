// The app's root: two native tabs, each with its own stack, which share the detail route.
// Plan 003, Decision 9, explains the structure.
import { ThemeProvider } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, UnistylesRuntime, useUnistyles } from 'react-native-unistyles';

import { apiConfig } from '@/core/config';
import { getDeviceSettings, useDirectionReloadPending } from '@/core/i18n';
import { createMarket, MarketProvider } from '@/core/market';
import {
  useAnnouncement,
  useCapsule,
  useHealth,
  useSetCapsuleInset,
  type Announcement,
  type CapsuleMessage,
} from '@/core/status';
import { createLogger } from '@/core/logging';
import { StocksViewportProvider } from '@/features/markets';
import { useLayoutDirection } from '@/ui/direction';
import { onLogoFailed, retryFailedLogos } from '@/ui/logo';
import { delay, onFeedbackPlayed } from '@/ui/motion';
import { useNavigationTheme, useTabBarColors } from '@/ui/navigation';
import { CapsuleSlot } from '@/ui/overlay';
import { StatusCapsule, type CapsuleContent } from '@/ui/status';

// The market's services: the stream, the prices, the connection's health and the query client.
// Created once, so Fast Refresh keeps it and restarts it rather than opening a second socket.
function newMarket() {
  return createMarket({
    config: apiConfig,
    language: getDeviceSettings().language,
    timings: {
      minDwellMs: delay.capsuleMinDwell,
      liveConfirmMs: delay.liveConfirm,
      refreshNoticeMs: delay.refreshNotice,
    },
  });
}

/**
 * The status capsule, connected: the capsule's state as a mark and text, its announcements, and
 * its height for lists, as plan 006, Decision 12, wires it. Exported for its tests.
 */
export function ConnectedCapsule() {
  const { t } = useTranslation('common');
  const { message } = useCapsule();
  const setInset = useSetCapsuleInset();

  useAnnouncement((key: Announcement) => {
    const text = t(`announce.${key}`);
    // Queued on iOS, so a row being read isn't cut off.
    if (Platform.OS === 'ios')
      AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
    else AccessibilityInfo.announceForAccessibility(text);
  });

  const content = message === undefined ? undefined : capsuleContent(message, t);
  return <StatusCapsule content={content} onInsetChange={setInset} />;
}

/** A message's mark, text and spoken text; outages read their longer announcement. */
function capsuleContent(
  message: CapsuleMessage,
  t: ReturnType<typeof useTranslation<'common'>>['t'],
): CapsuleContent {
  switch (message) {
    case 'connecting':
    case 'reconnecting': {
      const text = t(`capsule.${message}`);
      return { key: message, mark: 'pulse', text, spokenText: text };
    }
    case 'offline':
      return {
        key: message,
        mark: 'offline',
        text: t('capsule.offline'),
        spokenText: t('announce.offline'),
      };
    case 'unreachable':
      return {
        key: message,
        mark: 'offline',
        text: t('capsule.cantReachMarket'),
        spokenText: t('announce.cantReachMarket'),
      };
    case 'live': {
      const text = t('capsule.live');
      return { key: message, mark: 'live', text, spokenText: text };
    }
    case 'refreshFailed': {
      const text = t('capsule.refreshFailed');
      return { key: message, mark: 'dot', text, spokenText: text };
    }
  }
}

const hapticLog = createLogger('haptics');

/**
 * Development builds log every haptic the app plays, so a check can read them on any screen: the
 * iOS simulator plays none (plan 007, Decision 17).
 */
function useHapticLog() {
  useEffect(() => {
    if (!__DEV__) return;
    return onFeedbackPlayed(({ name, preset }) => hapticLog.info(`${name} (${preset})`));
  }, []);
}

const logoLog = createLogger('logos');

/** A logo that fails to load is an expected event, logged at `info` (plan 009, Decision 4). */
function useLogoLog() {
  useEffect(
    () =>
      onLogoFailed(({ url, message, missing }) =>
        logoLog.info(`${missing ? 'Missing' : 'Failed'}: ${url}`, message, { key: 'logo-failed' }),
      ),
    [],
  );
}

/** Logos that failed load again once prices are live, as failed data refetches. */
function LogoRetry() {
  const { healthy } = useHealth();
  useEffect(() => {
    if (healthy) retryFailedLogos();
  }, [healthy]);
  return null;
}

/**
 * The root renders nothing while a reload for the layout direction or the language is on its way,
 * behind the splash screen, so no frame shows the old direction and the market never connects.
 */
export default function RootLayout() {
  const reloading = useDirectionReloadPending();
  return reloading ? null : <App />;
}

function App() {
  const { t } = useTranslation(['markets', 'watchlist']);
  const direction = useLayoutDirection();
  const { theme } = useUnistyles();
  const navigationTheme = useNavigationTheme();
  const tabBarColors = useTabBarColors();
  const [market] = useState(newMarket);
  useHapticLog();
  useLogoLog();

  // The window behind every screen matches the theme, so no light frame shows between views.
  useEffect(() => {
    UnistylesRuntime.setRootViewBackgroundColor(theme.colors.bg);
  }, [theme.colors.bg]);

  return (
    <MarketProvider market={market}>
      <LogoRetry />
      <ThemeProvider value={navigationTheme}>
        {/* Gesture Handler 3 needs one root above every gesture: the rows' swipes. */}
        <GestureHandlerRootView style={styles.root}>
          {/* Android back from the Watchlist root returns to Stocks, the start destination. */}
          <StocksViewportProvider>
            <NativeTabs minimizeBehavior="never" backBehavior="initialRoute" {...tabBarColors}>
              <NativeTabs.Trigger name="(stocks)">
                {/* UIKit mirrors the system symbol in Arabic. The price chart always runs left to right. */}
                {Platform.OS === 'ios' && direction === 'rtl' ? (
                  <NativeTabs.Trigger.Icon
                    src={require('@/ui/icons/assets/stocks-chart.png')}
                    renderingMode="template"
                  />
                ) : (
                  <NativeTabs.Trigger.Icon sf="chart.line.uptrend.xyaxis" md="show_chart" />
                )}
                <NativeTabs.Trigger.Label>{t('markets:title')}</NativeTabs.Trigger.Label>
              </NativeTabs.Trigger>
              <NativeTabs.Trigger name="(watchlist)">
                <NativeTabs.Trigger.Icon
                  sf={{ default: 'star', selected: 'star.fill' }}
                  md="star"
                />
                <NativeTabs.Trigger.Label>{t('watchlist:title')}</NativeTabs.Trigger.Label>
              </NativeTabs.Trigger>
            </NativeTabs>
          </StocksViewportProvider>
          {/* Rendered once over every screen, after the tabs, so screen readers reach it last. */}
          <CapsuleSlot>
            <ConnectedCapsule />
          </CapsuleSlot>
        </GestureHandlerRootView>
        <StatusBar style="auto" />
      </ThemeProvider>
    </MarketProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
