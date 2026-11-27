// Unistyles' Metro integration swaps React Native's components for its own, so styles follow
// theme changes without re-rendering. It wraps the resolver, so it's applied last.
const { getDefaultConfig } = require('expo/metro-config');
const { withUnistylesConfig } = require('react-native-unistyles/metro');

module.exports = withUnistylesConfig(getDefaultConfig(__dirname));
