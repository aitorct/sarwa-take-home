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
    // iOS 26 and later, to fit the take-home's time frame: the design is built on Liquid Glass, and
    // earlier versions would need a non-glass version of each glass surface, built and checked
    // there. A production app would support them too.
    deploymentTarget: '26.0',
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
    // Android release builds also allow cleartext to EXPO_PUBLIC_API_URL's host, when it's set.
    ['./plugins/with-local-cleartext', { apiUrl: process.env.EXPO_PUBLIC_API_URL }],
    // Lets the shell profile release builds, for Argent's native profiler.
    './plugins/with-profileable',
    [
      'expo-font',
      {
        // Android draws its icons from Material Symbols, embedded at build time so a glyph is
        // there on the first frame; iOS uses SF Symbols. Plan 006, Decision 15.
        android: {
          fonts: [
            './node_modules/@expo-google-fonts/material-symbols/400Regular/MaterialSymbols_400Regular.ttf',
            './node_modules/@expo-google-fonts/material-symbols/400Regular_Filled/MaterialSymbols_400Regular_Filled.ttf',
          ],
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
