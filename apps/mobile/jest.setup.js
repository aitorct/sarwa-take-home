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
// the lines a canvas holds; the sparkline's path is tested through a recorder. A built path keeps
// the commands that made it, and each path's view carries its path and color, so a test can tell
// whether two places draw the same line.
jest.mock('react-native-skia', () => {
  const { View } = require('react-native');
  const builder = () => {
    const commands = [];
    const self = {
      moveTo: (...args) => (commands.push(['M', ...args]), self),
      lineTo: (...args) => (commands.push(['L', ...args]), self),
      cubicTo: (...args) => (commands.push(['C', ...args]), self),
      close: () => (commands.push(['Z']), self),
      build: () => ({ commands: [...commands] }),
      detach: () => ({ commands: [...commands] }),
    };
    return self;
  };
  const passThrough = ({ children }) => require('react').createElement(View, null, children);
  return {
    Canvas: View,
    Path: ({ opacity, path, color }) =>
      require('react').createElement(View, { testID: 'skia-path', opacity, path, color }),
    Group: passThrough,
    Circle: () => null,
    Line: passThrough,
    LinearGradient: () => null,
    DashPathEffect: () => null,
    rect: (x, y, width, height) => ({ x, y, width, height }),
    vec: (x = 0, y = x) => ({ x, y }),
    Skia: {
      PathBuilder: { Make: builder },
      Path: { Interpolate: (end) => end },
      XYWHRect: (x, y, width, height) => ({ x, y, width, height }),
    },
  };
});

// Victory Native draws through Skia, whose mock draws nothing, so the chart's tests use a stand-in
// that lays the points out on its explicit size, as Victory's linear scales would, and calls
// `renderOutside`, where the chart draws. Paths are tested through their builder instead.
jest.mock('victory-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  const scale = (domain, range) => {
    const [d0, d1] = domain;
    const [r0, r1] = range;
    return (value) => (d1 === d0 ? (r0 + r1) / 2 : r0 + ((value - d0) / (d1 - d0)) * (r1 - r0));
  };
  function CartesianChart({ data, xKey, yKeys, renderOutside, explicitSize, padding = {} }) {
    const width = explicitSize?.width ?? 400;
    const height = explicitSize?.height ?? 300;
    const key = yKeys[0];
    const xs = data.map((datum) => datum[xKey]);
    const ys = data.map((datum) => datum[key]);
    const xScale = scale(
      [Math.min(...xs), Math.max(...xs)],
      [padding.left ?? 0, width - (padding.right ?? 0)],
    );
    const yScale = scale(
      [Math.min(...ys), Math.max(...ys)],
      [height - (padding.bottom ?? 0), padding.top ?? 0],
    );
    const points = data.map((datum) => ({
      x: xScale(datum[xKey]),
      xValue: datum[xKey],
      y: yScale(datum[key]),
      yValue: datum[key],
    }));
    return React.createElement(
      View,
      { testID: 'cartesian-chart' },
      renderOutside?.({
        points: { [key]: points },
        xScale,
        yScale,
        chartBounds: { left: 0, right: width, top: 0, bottom: height },
        canvasSize: { width, height },
      }),
    );
  }
  return {
    CartesianChart,
    useLinePath: () => ({ path: {} }),
    useAreaPath: () => ({ path: {} }),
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
