// Two projects: the app's tests on jest-expo, and the tooling tests, such as the lint rules, on Node.
module.exports = {
  projects: [
    {
      displayName: 'app',
      preset: 'jest-expo',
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
