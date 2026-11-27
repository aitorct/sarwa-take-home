import type { ExpoConfig } from 'expo/config';

// EXPO_PUBLIC_API_URL's host, when set, so Android release builds allow cleartext to it too.
// Plan 005, Decision 8, explains the plugin.
function hostOf(url: string | undefined): string | undefined {
  if (!url?.trim()) return undefined;
  try {
    return new URL(url.trim()).hostname || undefined;
  } catch {
    return undefined;
  }
}
const apiHost = hostOf(process.env.EXPO_PUBLIC_API_URL);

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
    ['./plugins/with-local-cleartext', { extraHosts: apiHost ? [apiHost] : [] }],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
