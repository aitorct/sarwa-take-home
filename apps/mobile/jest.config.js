// Two projects: the app's tests on jest-expo, and the tooling tests, such as the lint rules, on Node.
module.exports = {
  projects: [
    {
      displayName: 'app',
      preset: 'jest-expo',
      setupFiles: [
        // Published mocks for native modules, such as Pulsar's.
        '<rootDir>/jest.setup.js',
        // The same Intl polyfills as the app, so tests run the NumberFormat the devices run.
        '<rootDir>/src/lib/format/polyfills.ts',
        // Unistyles' mocks first, then the app's configuration, as Unistyles documents.
        'react-native-unistyles/mocks',
        '<rootDir>/src/ui/theme/unistyles.ts',
      ],
      setupFilesAfterEnv: ['<rootDir>/jest.setup-after-env.js'],
      // Reanimated's resolver with the upstream fix for pnpm; the file explains it.
      resolver: '<rootDir>/tooling/jest-resolver.js',
      // jest-expo's list, plus FormatJS, which ships only ES modules.
      transformIgnorePatterns: [
        '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base|standard-navigation|@formatjs))',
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
