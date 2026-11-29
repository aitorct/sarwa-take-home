import type { ExpoConfig } from 'expo/config';

// Node loads the theme's TypeScript directly, stripping its types, so the import names its file.
import { darkColors, lightColors } from './src/ui/theme/colors.ts';

// The splash screen and Android's window show each theme's screen background, so the app opens on
// the color Stocks draws (plan 009, Decision 11).
const launchBackgrounds = { light: lightColors.bg, dark: darkColors.bg };

const config: ExpoConfig = {
  name: 'Markets',
  slug: 'markets',
  version: '1.0.0',
  scheme: 'markets',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  // The app icon, from the mark in docs/design/mark/. This flat one is only Android's legacy icon.
  icon: './assets/icon/markets-icon.png',
  ios: {
    // Icon Composer's document: the line as one Liquid Glass layer, with its dark, clear and tinted
    // appearances.
    icon: './assets/icon/markets.icon',
    bundleIdentifier: 'com.aitorct.markets',
    // iOS 26 and later, to fit the take-home's time frame: the design is built on Liquid Glass, and
    // earlier versions would need a non-glass version of each glass surface, built and checked
    // there. A production app would support them too.
    deploymentTarget: '26.0',
    supportsTablet: false,
  },
  android: {
    package: 'com.aitorct.markets',
    // The glyph at 0.84, so a circle mask leaves room around it, and the same glyph for themed icons.
    adaptiveIcon: {
      foregroundImage: './assets/icon/adaptive-glyph.png',
      monochromeImage: './assets/icon/adaptive-glyph.png',
      backgroundColor: lightColors.accent,
    },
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
        supportedLocales: ['en', 'es', 'ar'],
        supportsRTL: true,
      },
    ],
    // Android release builds also allow cleartext to EXPO_PUBLIC_API_URL's host, when it's set.
    ['./plugins/with-local-cleartext', { apiUrl: process.env.EXPO_PUBLIC_API_URL }],
    // Lets the shell profile release builds, for Argent's native profiler.
    './plugins/with-profileable',
    [
      'expo-splash-screen',
      {
        // The glyph about 100 points or dp wide, in the accent; the light accent reaches only 3.3:1
        // on cobalt night, so dark draws the dark one.
        image: './assets/icon/splash-glyph.png',
        imageWidth: 100,
        backgroundColor: launchBackgrounds.light,
        dark: {
          image: './assets/icon/splash-glyph-dark.png',
          backgroundColor: launchBackgrounds.dark,
        },
      },
    ],
    // Android's window behind the first render, in the same backgrounds.
    ['./plugins/with-window-background', launchBackgrounds],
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
