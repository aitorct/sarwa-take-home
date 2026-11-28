// Rewrites incoming links before Expo Router navigates, as its native-intent guide describes. The
// component gallery exists in development builds only, so elsewhere its link opens Stocks as it
// stands. Without the rewrite, the gallery's protected route falls back to Stocks by adding a
// second Stocks screen with a back button.
import type { NativeIntent } from 'expo-router';

/**
 * The path part of a link, normalized: with or without the scheme, as in markets://gallery,
 * markets:///gallery or /gallery, with repeated slashes collapsed, route groups such as (stocks)
 * dropped, any query or fragment removed, and in lowercase.
 */
function pathOf(link: string): string {
  const path = link.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '/').split(/[?#]/)[0] ?? '';
  const segments = path
    .toLowerCase()
    .split('/')
    .filter((segment) => segment !== '' && !/^\(.*\)$/.test(segment));
  return `/${segments.join('/')}`;
}

export const redirectSystemPath: NativeIntent['redirectSystemPath'] = ({ path }) => {
  if (!__DEV__ && pathOf(path) === '/gallery') return '/';
  return path;
};
