// The release builds' link rewrite: the gallery's link, in any form a link can take, opens Stocks,
// and every other link passes through. Development builds keep the gallery.
import { redirectSystemPath } from '@/app/+native-intent';

const redirect = (path: string) => redirectSystemPath!({ path, initial: true });

/** Sets React Native's development flag, which the rewrite reads on each call. */
function setDev(value: boolean) {
  (globalThis as unknown as { __DEV__: boolean }).__DEV__ = value;
}

describe('the gallery link outside development builds', () => {
  const dev = __DEV__;

  afterEach(() => {
    setDev(dev);
  });

  it('opens Stocks for the gallery in every form of its link', () => {
    setDev(false);
    for (const path of [
      'markets://gallery',
      'markets:///gallery',
      '/gallery',
      '/gallery/',
      '//gallery',
      '/gallery?x=1',
      '/gallery#top',
      '/(stocks)/gallery',
      '/Gallery',
    ]) {
      expect(redirect(path)).toBe('/');
    }
  });

  it('passes every other link through', () => {
    setDev(false);
    for (const path of [
      'markets://asset/AAPL',
      '/watchlist',
      '/gallery-of-stocks',
      '/asset/gallery',
    ]) {
      expect(redirect(path)).toBe(path);
    }
  });

  it('keeps the gallery in development builds', () => {
    setDev(true);
    expect(redirect('markets://gallery')).toBe('markets://gallery');
  });
});
