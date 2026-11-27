// Rewrites incoming links before Expo Router navigates, as its native-intent guide describes. The
// component gallery exists in development builds only, so elsewhere its link opens Stocks as it
// stands. Without the rewrite, the gallery's protected route falls back to Stocks by adding a
// second Stocks screen with a back button.
import type { NativeIntent } from 'expo-router';

// The path part of a link, whether it arrives as markets://gallery or as /gallery.
function pathOf(link: string): string {
  return link.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '/').split(/[?#]/)[0] ?? '';
}

export const redirectSystemPath: NativeIntent['redirectSystemPath'] = ({ path }) => {
  if (!__DEV__ && pathOf(path).replace(/\/+$/, '') === '/gallery') return '/';
  return path;
};
