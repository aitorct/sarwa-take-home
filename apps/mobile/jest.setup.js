// Native modules that tests replace with their published mocks.
jest.mock('react-native-pulsar', () => require('react-native-pulsar/jest-mock'));

// The app's logger writes to the console in development builds; tests capture it instead.
require('./src/core/logging').setLogSink(null);
