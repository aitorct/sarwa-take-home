// Native modules that tests replace with their published mocks.
jest.mock('react-native-pulsar', () => require('react-native-pulsar/jest-mock'));
// Gesture Handler 3.3, the version SDK 58 pins, installs its UI-runtime bindings through Worklets
// when it loads, and under Worklets' Jest resolver that throws. Gesture Handler 3.5.0's jestSetup
// mocks the step as a no-op (software-mansion/react-native-gesture-handler#4613, fixed in #4615);
// these two lines are the same mocks. Remove them once the SDK's Gesture Handler is 3.5 or later.
jest.mock('react-native-gesture-handler/src/handlers/gestures/installUIRuntimeBindings', () => ({
  installUIRuntimeBindings: () => undefined,
}));
jest.mock(
  'react-native-gesture-handler/lib/module/handlers/gestures/installUIRuntimeBindings',
  () => ({
    installUIRuntimeBindings: () => undefined,
  }),
);

// The app's logger writes to the console in development builds; tests capture it instead.
require('./src/core/logging').setLogSink(null);

// Skia's own mock needs CanvasKit from its Node test environment, which jest-expo doesn't load.
// Components get a canvas that draws nothing, with one test-ID view per path, so tests can count
// the lines a canvas holds; the sparkline's path is tested through a recorder.
jest.mock('react-native-skia', () => {
  const { View } = require('react-native');
  const builder = () => {
    const self = {
      moveTo: () => self,
      lineTo: () => self,
      cubicTo: () => self,
      close: () => self,
      build: () => ({}),
      detach: () => ({}),
    };
    return self;
  };
  return {
    Canvas: View,
    Path: ({ opacity }) => require('react').createElement(View, { testID: 'skia-path', opacity }),
    Skia: { PathBuilder: { Make: builder } },
  };
});

// Expo Router draws an iOS link that has a menu or a preview inside its native preview view, which
// it loads only in the bridgeless runtime. Jest's runtime isn't bridgeless, so the view is missing
// and the whole link, its trigger included, renders nothing. The mock draws the link's children,
// as Android does with the same link: the trigger, with no menu.
jest.mock('expo-router/build/link/preview/native', () => ({
  ...jest.requireActual('expo-router/build/link/preview/native'),
  NativeLinkPreview: ({ children }) => children,
}));
