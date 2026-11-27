// The app's entry. Runtime setup runs here, in order, before any route module:
// the Intl polyfills first, so every formatter sees them, then the themes, so every
// StyleSheet.create sees them.
import './lib/format/polyfills';
import './ui/theme/unistyles';
import 'expo-router/entry';
