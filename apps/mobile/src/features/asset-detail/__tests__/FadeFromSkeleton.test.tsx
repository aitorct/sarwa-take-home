import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';

import { FadeFromSkeleton } from '../skeleton/FadeFromSkeleton';

/** The skeleton reads the connection, so it renders under a market. */
function mount(active: boolean, content: ReactNode = <Text>Content</Text>) {
  const { market } = createTestMarket();
  return render(
    <MarketProvider market={market}>
      <FadeFromSkeleton active={active}>{content}</FadeFromSkeleton>
    </MarketProvider>,
  );
}

const LAYOUT = { nativeEvent: { layout: { x: 0, y: 0, width: 402, height: 900 } } };

describe('FadeFromSkeleton', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('shows the content at once, under a skeleton hidden from screen readers', async () => {
    await mount(true);
    expect(screen.getByText('Content')).toBeOnTheScreen();
    expect(screen.getByTestId('skeleton-fade', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('skeleton-fade')).toBeNull();
  });

  it('fades the skeleton out once the layout has held for a frame, then drops it', async () => {
    await mount(true);
    const content = screen.getByText('Content').parent!;
    await fireEvent(content, 'layout', LAYOUT);
    // Two frames with no new layout start the fade.
    await act(async () => jest.advanceTimersByTime(50));
    expect(screen.getByTestId('skeleton-fade', { includeHiddenElements: true })).toBeTruthy();
    // Reanimated's test mock never reports the fade's end, so the fallback drops the skeleton.
    await act(async () => jest.advanceTimersByTime(1000));
    expect(screen.queryByTestId('skeleton-fade', { includeHiddenElements: true })).toBeNull();
  });

  it('shows no skeleton when the screen opened with its stock cached', async () => {
    await mount(false);
    expect(screen.queryByTestId('skeleton-fade', { includeHiddenElements: true })).toBeNull();
  });
});
