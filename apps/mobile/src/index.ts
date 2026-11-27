// The app's entry. Runtime setup runs here, in order, before any route module:
// the Intl polyfills first, so every formatter and plural rule sees them; then the themes, so
// every StyleSheet.create sees them; then translation, in the device's language; then haptics.
import './lib/format/polyfills';
import './ui/theme/unistyles';
import './i18n';
import './ui/motion/setup';
import 'expo-router/entry';

// Temporary, for plan 004: checks that each device reaches the mock server. Removed in task 11.
import { runServerProbe } from './core/api/probe';

if (__DEV__) runServerProbe();
