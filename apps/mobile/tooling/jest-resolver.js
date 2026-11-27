// Reanimated's Jest resolver (react-native-reanimated/jest/resolver, 4.7.1), with the fix that
// react-native-worklets 0.14.0 ships for pnpm (software-mansion/react-native-reanimated#10821).
//
// Expo SDK 58 pins Worklets 0.13.0, whose resolver checks for "react-native-worklets" anywhere in
// a path. pnpm names each package's folder after its peers, such as
// .pnpm/react-native-reanimated@4.7.1_react-native-worklets@0.13.0_…, so every Reanimated module
// resolved to its web version and tests failed on import (issue #10822). This version matches the
// package folders themselves, for Worklets and for Reanimated.
//
// Remove it, and point jest.config.js back at Reanimated's resolver, once the SDK ships Worklets
// 0.14 or later.
const path = require('node:path');

const WORKLETS_DIR = /[\\/]react-native-worklets[\\/](src|lib)[\\/]/;
const REANIMATED_DIR = /[\\/]react-native-reanimated[\\/](src|lib)[\\/]/;

// Reanimated modules that use their web implementation under Jest, from Reanimated's resolver.
const WEB_ONLY_IN_JEST = new Set([
  'initializers',
  'mutables',
  'mappers',
  'ConfigHelper',
  'UpdateLayoutAnimations',
  'useAnimatedRef',
  'useAnimatedStyle',
  'WorkletEventHandler',
  'JSPropsUpdater',
  'updateProps',
  'util',
  'css/component/AnimatedComponent',
]);

function withoutNativeExtensions(options) {
  return { ...options, extensions: options.extensions?.filter((ext) => !ext.includes('native')) };
}

/** @type {import('jest-resolve').SyncResolver} */
module.exports = (request, options) => {
  const basedir = options.basedir + path.sep;
  const basename = request.split('/').pop();
  const isWebOnly = [...WEB_ONLY_IN_JEST].some((entry) =>
    entry.includes('/') ? request.endsWith(entry) : basename === entry,
  );

  if (request.startsWith('.') && isWebOnly && REANIMATED_DIR.test(basedir)) {
    return options.defaultResolver(request, withoutNativeExtensions(options));
  }
  if (
    WORKLETS_DIR.test(basedir) ||
    request === 'react-native-worklets' ||
    request.startsWith('react-native-worklets/')
  ) {
    return options.defaultResolver(request, withoutNativeExtensions(options));
  }
  return options.defaultResolver(request, options);
};
