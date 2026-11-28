import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import { AssetLogo, LOGO_TRANSITION } from '../AssetLogo';
import { onLogoFailed, resetFailedLogos, retryFailedLogos } from '../failed';
import { prefetchLogos } from '../prefetch';

const URL = 'http://localhost:4000/logos/AAPL-1a2b3c4d.png';
const OTHER = 'http://localhost:4000/logos/MSFT-9a8b7c6d.png';

afterEach(() => {
  cleanup();
  resetFailedLogos();
  jest.restoreAllMocks();
});

const image = (id = 'AAPL') =>
  screen.queryByTestId(`logo-${id}-image`, { includeHiddenElements: true });

/** expo-image's native view reports a failure as a native event carrying the loader's message. */
async function fail(message: string, id = 'AAPL') {
  await fireEvent(image(id)!, 'error', { nativeEvent: { error: message } });
}

describe('AssetLogo', () => {
  it('draws the image over an empty circle, with no monogram, and the cache, recycling key and transition the plan sets', async () => {
    await render(<AssetLogo id="AAPL" symbol="AAPL" logoUrl={URL} scale={1} />);
    // While the logo loads, the circle shows the placeholder's color, never the letter.
    expect(screen.queryByText('A', { includeHiddenElements: true })).toBeNull();
    const props = image()!.props;
    expect(props.cachePolicy).toBe('memory-disk');
    expect(props.recyclingKey).toBe('AAPL');
    expect(LOGO_TRANSITION).toEqual({
      duration: 150,
      effect: 'cross-dissolve',
      timing: 'linear',
      skipOnCacheHit: 'memory',
    });
    expect(props.transition).toEqual(LOGO_TRANSITION);
  });

  it('shows only the monogram for an asset without a logo', async () => {
    await render(<AssetLogo id="BRK-B" symbol="BRK.B" logoUrl={undefined} scale={1} />);
    expect(screen.getByText('B', { includeHiddenElements: true })).toBeTruthy();
    expect(image('BRK-B')).toBeNull();
  });

  it('is hidden from screen readers, since the name or symbol beside it reads', async () => {
    await render(<AssetLogo id="AAPL" symbol="AAPL" logoUrl={URL} scale={1} />);
    expect(screen.queryByText('A')).toBeNull();
  });

  it('lays the image out at the row’s size and scales it to a smaller circle, so both share a decode', async () => {
    await render(<AssetLogo id="AAPL" symbol="AAPL" logoUrl={URL} size={24} scale={1.3} />);
    const style = StyleSheet.flatten(image()!.props.style);
    expect(style.width).toBeCloseTo(36 * 1.3);
    expect(style.height).toBeCloseTo(36 * 1.3);
    expect(style.transform).toEqual([{ scale: 24 / 36 }]);
  });

  it('keeps a row-sized image unscaled', async () => {
    await render(<AssetLogo id="AAPL" symbol="AAPL" logoUrl={URL} scale={1} />);
    const style = StyleSheet.flatten(image()!.props.style);
    expect(style.width).toBe(36);
    expect(style.transform).toEqual([]);
  });

  it('falls back to the monogram everywhere the failed logo shows, and reports it once', async () => {
    const failures: unknown[] = [];
    const stop = onLogoFailed((failure) => failures.push(failure));
    await render(
      <>
        <AssetLogo id="AAPL" symbol="AAPL" logoUrl={URL} scale={1} />
        <AssetLogo id="AAPL" symbol="AAPL" logoUrl={URL} size={24} scale={1} />
        <AssetLogo id="MSFT" symbol="MSFT" logoUrl={OTHER} scale={1} />
      </>,
    );
    await fireEvent(
      screen.getAllByTestId('logo-AAPL-image', { includeHiddenElements: true })[0]!,
      'error',
      {
        nativeEvent: {
          error: 'Download marked as failed because of invalid response status code 503',
        },
      },
    );
    expect(
      screen.queryAllByTestId('logo-AAPL-image', { includeHiddenElements: true }),
    ).toHaveLength(0);
    expect(screen.getAllByText('A', { includeHiddenElements: true })).toHaveLength(2);
    expect(image('MSFT')).not.toBeNull();
    expect(failures).toEqual([
      { url: URL, message: expect.stringContaining('503'), missing: false },
    ]);
    stop();
  });

  it('retries a failed logo when asked, as when prices are live again or on a pull', async () => {
    await render(<AssetLogo id="AAPL" symbol="AAPL" logoUrl={URL} scale={1} />);
    await fail('The request timed out.');
    expect(image()).toBeNull();
    await act(() => retryFailedLogos());
    expect(image()).not.toBeNull();
  });

  it.each([
    ['iOS', 'Download marked as failed because of invalid response status code 404'],
    [
      'Android',
      'Failed to load resource\n  There was 1 root cause:\n  com.bumptech.glide.load.HttpException(Not Found, status code: 404)',
    ],
  ])(
    'never retries a missing logo in the session, from %s’s message',
    async (_platform, message) => {
      await render(<AssetLogo id="AAPL" symbol="AAPL" logoUrl={URL} scale={1} />);
      await fail(message);
      await act(() => retryFailedLogos());
      expect(image()).toBeNull();
    },
  );

  it('keeps a failure for a logo that mounts later, as a recycled row does', async () => {
    const { rerender } = await render(
      <AssetLogo id="AAPL" symbol="AAPL" logoUrl={URL} scale={1} />,
    );
    await fail('The request timed out.');
    await rerender(<AssetLogo id="MSFT" symbol="MSFT" logoUrl={OTHER} scale={1} />);
    expect(image('MSFT')).not.toBeNull();
    await rerender(<AssetLogo id="AAPL" symbol="AAPL" logoUrl={URL} scale={1} />);
    expect(image()).toBeNull();
  });
});

describe('prefetchLogos', () => {
  it('prefetches every logo the list carries, skipping assets without one and failed logos', async () => {
    const prefetch = jest.spyOn(Image, 'prefetch').mockResolvedValue(true);
    await render(<AssetLogo id="MSFT" symbol="MSFT" logoUrl={OTHER} scale={1} />);
    await fail('The request timed out.', 'MSFT');
    prefetchLogos([URL, undefined, OTHER]);
    expect(prefetch).toHaveBeenCalledTimes(1);
    expect(prefetch.mock.calls[0]![0]).toEqual([URL]);
  });

  it('does nothing for a list without logos', () => {
    const prefetch = jest.spyOn(Image, 'prefetch').mockResolvedValue(true);
    prefetchLogos([undefined]);
    expect(prefetch).not.toHaveBeenCalled();
  });
});
