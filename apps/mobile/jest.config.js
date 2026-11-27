// Two projects: the app's tests on jest-expo, and the tooling tests, such as the lint rules, on Node.
module.exports = {
  projects: [
    {
      displayName: 'app',
      preset: 'jest-expo',
      // Unistyles' mocks first, then the app's configuration, as Unistyles documents.
      setupFiles: ['react-native-unistyles/mocks', '<rootDir>/src/ui/theme/unistyles.ts'],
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
