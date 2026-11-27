import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Markets',
  slug: 'markets',
  version: '1.0.0',
  scheme: 'markets',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: 'com.aitorct.markets',
    supportsTablet: false,
  },
  android: {
    package: 'com.aitorct.markets',
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    [
      'expo-dev-client',
      {
        toolsButton: false,
        showMenuAtLaunch: false,
        skipOnboarding: true,
      },
    ],
    [
      'expo-localization',
      {
        supportedLocales: ['en', 'es'],
        supportsRTL: false,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
