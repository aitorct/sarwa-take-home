import type { AssetListItem, Quote } from '@markets/contracts';
import * as fixtures from '@markets/contracts/fixtures';
import { Stack } from 'expo-router';
import { act, cleanup, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { AccessibilityInfo } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';

import { initI18n } from '@/core/i18n';
import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';
import { watchlistCatalogs, watchlistStore } from '@/features/watchlist';
import { SWIPE } from '@/ui/gestures';

import { marketsCatalogs } from '../index';
import { menuCloseMs, WatchlistScreen } from '../WatchlistScreen';

initI18n({ markets: marketsCatalogs, watchlist: watchlistCatalogs });

// Jest runs no native layout, so a slot's height is measured as a row's would be on device, and
// the slot closes through Reanimated's timers as it would there.
jest.mock('../watchlist/measureSlot', () => ({ measureSlot: () => 64 }));

// Expo UI's views are native, which Jest renders as empty placeholders: the button becomes a plain
// pressable with the same label, and the Android menu is checked on device.
jest.mock('@/ui/native', () => {
  const { createElement } = jest.requireActual('react');
  const { Pressable, Text } = jest.requireActual('react-native');
  return {
    Button: ({ label, onPress }: { label: string; onPress: () => void }) =>
      createElement(
        Pressable,
        { accessibilityRole: 'button', onPress },
        createElement(Text, null, label),
      ),
    RowMenu: () => null,
  };
});

/** A valid list item: its quote within its own 24-hour range. */
function item(id: string, name: string, price: string): AssetListItem {
  const quote: Quote = {
    ...fixtures.quote,
    id,
    price,
    reference24h: price,
    low24h: price,
    high24h: price,
    ts: fixtures.FIXTURE_NOW,
  };
  return { ...fixtures.assetListItem, id, symbol: id, name, quote };
}

const AAPL = item('AAPL', 'Apple Inc.', '189.23');
const MSFT = item('MSFT', 'Microsoft Corp.', '412.10');
const NVDA = item('NVDA', 'NVIDIA Corp.', '203.80');

type Setup = ReturnType<typeof createTestMarket>;

async function mountScreen(setup: Setup) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <GestureHandlerRootView>
      <MarketProvider market={setup.market}>{children}</MarketProvider>
    </GestureHandlerRootView>
  );
  await renderRouter(
    { _layout: () => <Stack />, index: WatchlistScreen },
    { initialUrl: '/', wrapper },
  );
  await wait(100);
}

async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

/** The rows' names, top to bottom. */
function rows() {
  return screen
    .queryAllByRole('button')
    .map((button) => button.props.accessibilityLabel as string | undefined)
    .filter((label): label is string => label?.includes(', ') ?? false);
}

function row(name: string) {
  return screen.getByRole('button', { name: new RegExp(`^${name}`) });
}

async function swipe(id: string) {
  const pan = createGestureController(`swipe-${id}`);
  await act(async () => {
    pan.begin({ translationX: 0 });
    pan.activate({ translationX: SWIPE.activation });
    pan.update({ translationX: SWIPE.activation + 100 });
    pan.end({ translationX: SWIPE.activation + 100, velocityX: 0 });
    jest.advanceTimersByTime(16);
  });
}

describe('WatchlistScreen', () => {
  let setup: Setup;

  beforeEach(() => {
    jest.useFakeTimers();
    setup = createTestMarket({ responses: new Map([['/assets', { assets: [AAPL, MSFT, NVDA] }]]) });
    // The most recently starred first.
    watchlistStore.setState({ ids: ['NVDA', 'MSFT', 'AAPL'] });
  });

  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('shows the starred stocks, most recently starred first', async () => {
    await mountScreen(setup);
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Microsoft Corp., MSFT', 'Apple Inc., AAPL']);
    expect(screen.getByText('Simulated market · 24-hour change')).toBeTruthy();
  });

  it('removes a swiped stock from the store at once, then its row', async () => {
    await mountScreen(setup);
    await swipe('MSFT');
    expect(watchlistStore.getState().ids).toEqual(['NVDA', 'AAPL']);
    // Reanimated's Jest mock ends timings at once; the motion is checked on device.
    await wait(600);
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Apple Inc., AAPL']);
  });

  it('removes a stock at once when the store drops it from elsewhere', async () => {
    await mountScreen(setup);
    await act(async () => watchlistStore.getState().remove('MSFT'));
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Apple Inc., AAPL']);
  });

  it('keeps a row a screen reader removed, frozen, until it has gone', async () => {
    await mountScreen(setup);
    await act(async () =>
      fireEvent(row('Microsoft Corp.'), 'accessibilityAction', {
        nativeEvent: { actionName: 'toggleWatch' },
      }),
    );
    expect(watchlistStore.getState().ids).toEqual(['NVDA', 'AAPL']);
    // The row stays in place, still reading as watched, with no actions.
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Microsoft Corp., MSFT', 'Apple Inc., AAPL']);
    const leaving = row('Microsoft Corp.');
    expect(leaving.props.accessibilityValue.text).toContain('on your Watchlist');
    expect(leaving.props.accessibilityActions).toEqual([]);
    await wait(600);
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Apple Inc., AAPL']);
  });

  it('shows the empty state on the first frame with nothing starred, whatever the request is doing', async () => {
    watchlistStore.setState({ ids: [] });
    setup.responses.set('/assets', { status: 500, body: fixtures.apiError });
    await mountScreen(setup);
    expect(screen.getByText('Nothing on your Watchlist yet')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Browse Stocks' })).toBeTruthy();
    expect(screen.queryByText('Simulated market · 24-hour change')).toBeNull();
    expect(screen.queryByLabelText('Loading')).toBeNull();
    expect(screen.queryByText('Couldn’t load the market')).toBeNull();
  });

  it('shows placeholders while the list loads, then the rows', async () => {
    setup.responses.clear();
    await mountScreen(setup);
    expect(screen.getByLabelText('Loading')).toBeTruthy();
    expect(rows()).toEqual([]);
    setup.responses.set('/assets', { assets: [AAPL, MSFT, NVDA] });
    await wait(5000);
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Microsoft Corp., MSFT', 'Apple Inc., AAPL']);
  });

  it('shows the empty state after the last row leaves', async () => {
    watchlistStore.setState({ ids: ['AAPL'] });
    await mountScreen(setup);
    await swipe('AAPL');
    await wait(600);
    expect(rows()).toEqual([]);
    expect(screen.getByText('Nothing on your Watchlist yet')).toBeTruthy();
    expect(screen.queryByText('Simulated market · 24-hour change')).toBeNull();
  });

  it('moves a screen reader’s focus to the next row once the row has gone and the confirmation was spoken', async () => {
    const listeners: Record<string, () => void> = {};
    jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockImplementation((event: string, handler: unknown) => {
        listeners[event] = handler as () => void;
        return { remove: () => {} } as ReturnType<typeof AccessibilityInfo.addEventListener>;
      });
    const focus = jest
      .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
      .mockImplementation(() => {});
    const announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
      .mockImplementation(() => {});
    await mountScreen(setup);

    await act(async () =>
      fireEvent(row('Microsoft Corp.'), 'accessibilityAction', {
        nativeEvent: { actionName: 'toggleWatch' },
      }),
    );
    expect(announce).toHaveBeenCalledWith('Removed from Watchlist', { queue: true });
    await wait(600);
    // The row has gone, but the confirmation is still being spoken.
    expect(rows()).toEqual(['NVIDIA Corp., NVDA', 'Apple Inc., AAPL']);
    expect(focus).not.toHaveBeenCalled();

    await act(async () => listeners.announcementFinished?.());
    expect(focus).toHaveBeenCalledTimes(1);
    expect(focus.mock.calls[0]?.[1]).toBe('focus');
    jest.restoreAllMocks();
  });

  it('waits for iOS’s context menu to close, longer while it cross-fades under Reduce Motion', () => {
    // Measured on device from the action to the menu's last frame, plus a frame.
    expect(menuCloseMs(false)).toBe(250);
    expect(menuCloseMs(true)).toBe(330);
  });

  it('hides a starred stock the market no longer lists, keeping it saved', async () => {
    watchlistStore.setState({ ids: ['INTC', 'AAPL'] });
    await mountScreen(setup);
    expect(rows()).toEqual(['Apple Inc., AAPL']);
    expect(watchlistStore.getState().ids).toEqual(['INTC', 'AAPL']);
  });
});
