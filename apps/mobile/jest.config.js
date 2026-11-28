// Two projects: the app's tests on jest-expo, and the tooling tests, such as the lint rules, on Node.
const expoPreset = require('jest-expo/jest-preset');

// jest-expo compiles .js, .jsx, .ts and .tsx files with its Babel transform. d3 ships only .mjs
// files, so tests compile those with the same transform, as Jest's transformIgnorePatterns guide
// describes, and run the same d3 code as the app.
const babelTransform = expoPreset.transform['\\.[jt]sx?$'];

module.exports = {
  projects: [
    {
      displayName: 'app',
      preset: 'jest-expo',
      setupFiles: [
        // Published mocks for native modules, such as Pulsar's.
        '<rootDir>/jest.setup.js',
        // Gesture Handler's mocks, as its testing guide describes.
        'react-native-gesture-handler/jestSetup.js',
        // The same Intl polyfills as the app, so tests run the NumberFormat the devices run.
        '<rootDir>/src/lib/format/polyfills.ts',
        // Unistyles' mocks first, then the app's configuration, as Unistyles documents.
        'react-native-unistyles/mocks',
        '<rootDir>/src/ui/theme/unistyles.ts',
      ],
      setupFilesAfterEnv: ['<rootDir>/jest.setup-after-env.js'],
      // Reanimated's resolver with the upstream fix for pnpm; the file explains it.
      resolver: '<rootDir>/tooling/jest-resolver.js',
      transform: { '\\.mjs$': babelTransform },
      // jest-expo's list, plus FormatJS and d3, which ship only ES modules.
      transformIgnorePatterns: [
        '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base|standard-navigation|@formatjs|d3-shape|d3-path))',
        '/node_modules/react-native-reanimated/plugin/',
        '/node_modules/@react-native/babel-preset/',
      ],
      testPathIgnorePatterns: ['/node_modules/', '<rootDir>/tooling/', '/ios/', '/android/'],
    },
    {
      displayName: 'tooling',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/tooling/**/*.test.js'],
      transform: {},
    },
  ],
};
