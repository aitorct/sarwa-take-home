import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { initI18n } from '@/core/i18n';
import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';

import { FadeFromSkeleton } from '../skeleton/FadeFromSkeleton';

initI18n({});

const LAYOUT = { nativeEvent: { layout: { x: 0, y: 0, width: 402, height: 900 } } };

/** The skeleton reads the connection, so it renders under a market. */
async function mount(ready: boolean) {
  const { market } = createTestMarket();
  const tree = (isReady: boolean) => (
    <MarketProvider market={market}>
      <FadeFromSkeleton ready={isReady} fetching>
        {isReady ? <Text>Content</Text> : null}
      </FadeFromSkeleton>
    </MarketProvider>
  );
  const view = await render(tree(ready));
  return { arrive: () => act(async () => view.rerender(tree(true))) };
}

const skeleton = () => screen.queryByTestId('detail-skeleton', { includeHiddenElements: true });

describe('FadeFromSkeleton', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('shows the skeleton, read as loading, while the stock is unknown', async () => {
    await mount(false);
    expect(screen.getByLabelText('Loading')).toBeOnTheScreen();
    expect(screen.queryByText('Content')).toBeNull();
  });

  it('shows the content at once when it arrives, under the same skeleton, hidden from screen readers', async () => {
    const { arrive } = await mount(false);
    const before = skeleton();
    await arrive();
    expect(screen.getByText('Content')).toBeOnTheScreen();
    // The same skeleton covers the content, so its chart line stays drawn.
    expect(skeleton()).toBe(before);
    expect(screen.queryByTestId('detail-skeleton')).toBeNull();
    expect(screen.queryByLabelText('Loading')).toBeNull();
  });

  it('fades the skeleton out once the layout has held for a frame, then drops it', async () => {
    const { arrive } = await mount(false);
    await arrive();
    await fireEvent(screen.getByText('Content').parent!, 'layout', LAYOUT);
    // Two frames with no new layout start the fade.
    await act(async () => jest.advanceTimersByTime(50));
    expect(skeleton()).not.toBeNull();
    // Reanimated's test mock never reports the fade's end, so the fallback drops the skeleton.
    await act(async () => jest.advanceTimersByTime(1000));
    expect(skeleton()).toBeNull();
  });

  it('shows no skeleton when the screen opened with its stock cached', async () => {
    await mount(true);
    expect(screen.getByText('Content')).toBeOnTheScreen();
    expect(skeleton()).toBeNull();
  });
});
