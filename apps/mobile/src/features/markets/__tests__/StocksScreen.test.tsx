import type { AssetListItem, Quote } from '@markets/contracts';
import * as fixtures from '@markets/contracts/fixtures';
import { Stack } from 'expo-router';
import { act, cleanup, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { initI18n } from '@/core/i18n';
import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';
import { watchlistCatalogs } from '@/features/watchlist';

import { marketsCatalogs } from '../index';
import { StocksScreen } from '../StocksScreen';

initI18n({ markets: marketsCatalogs, watchlist: watchlistCatalogs });

// Legend List mounts rows past the first only after native layout and item measurement, which
// Jest doesn't run. These tests cover the screen's states and order, not virtualization, so the
// list renders every item in a plain scroll view, with the same header, empty view and refresh
// control. The list's own behavior is checked on device (plan 006, Decision 1).
// Expo UI's button is a native view, which Jest renders as an empty placeholder, so the app's
// own wrapper becomes a plain pressable with the same label and handler.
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
  };
});

jest.mock('@legendapp/list/react-native', () => {
  const { createElement, Fragment } = jest.requireActual('react');
  const { ScrollView } = jest.requireActual('react-native');
  return {
    LegendList: (props: {
      data: unknown[];
      keyExtractor: (item: unknown, index: number) => string;
      renderItem: (info: { item: unknown; index: number }) => unknown;
      ListHeaderComponent?: unknown;
      ListEmptyComponent?: unknown;
      refreshControl?: unknown;
    }) =>
      createElement(
        ScrollView,
        { testID: 'stock-list', refreshControl: props.refreshControl },
        props.ListHeaderComponent,
        props.data.length === 0
          ? props.ListEmptyComponent
          : props.data.map((item, index) =>
              createElement(
                Fragment,
                { key: props.keyExtractor(item, index) },
                props.renderItem({ item, index }),
              ),
            ),
      ),
  };
});

/** A valid list item: its quote within its own 24-hour range. */
function item(id: string, name: string, low: string, price: string, high: string): AssetListItem {
  const quote: Quote = {
    ...fixtures.quote,
    id,
    price,
    reference24h: price,
    low24h: low,
    high24h: high,
    ts: fixtures.FIXTURE_NOW,
  };
  return { ...fixtures.assetListItem, id, symbol: id, name, quote };
}

const AAPL = item('AAPL', 'Apple Inc.', '186.95', '189.23', '190.10');
const MSFT = item('MSFT', 'Microsoft Corp.', '405.00', '412.10', '415.00');
const FAILURE = { status: 500, body: fixtures.apiError };

type Setup = ReturnType<typeof createTestMarket>;

async function mountScreen(setup: Setup) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <GestureHandlerRootView>
      <MarketProvider market={setup.market}>{children}</MarketProvider>
    </GestureHandlerRootView>
  );
  // In a stack, as the app's Stocks tab is, so the screen has its header.
  await renderRouter(
    { _layout: () => <Stack />, index: StocksScreen },
    { initialUrl: '/', wrapper },
  );
}

async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

/** Makes the stream live, so failed requests count as failures while connected. */
async function goLive(setup: Setup) {
  await act(async () => {
    setup.sockets.latest().open();
    // With no rows held, a heartbeat makes the stream ready; with rows, the snapshot does.
    setup.sockets.latest().receive({ v: 1, type: 'heartbeat', ts: Date.now() });
    setup.sockets.latest().receive({ v: 1, type: 'snapshot', quotes: [AAPL.quote] });
  });
}

/** Lets `ms` pass with the server's heartbeat every second, so the stream stays live. */
async function waitLive(setup: Setup, ms: number) {
  for (let elapsed = 0; elapsed < ms; elapsed += 1000) {
    await act(async () => {
      setup.sockets.latest().receive({ v: 1, type: 'heartbeat', ts: Date.now() });
      await jest.advanceTimersByTimeAsync(1000);
    });
  }
}

/** The rows' names, top to bottom. */
function rows() {
  return screen
    .queryAllByRole('button')
    .map((button) => button.props.accessibilityLabel as string | undefined)
    .filter((label): label is string => label?.includes(', ') ?? false);
}

/** The list's pull to refresh, as a pull would start it. */
async function pull() {
  const list = screen.getByTestId('stock-list', { includeHiddenElements: true });
  const control = list.props.refreshControl as { props: { onRefresh: () => void } };
  await act(async () => {
    control.props.onRefresh();
    await jest.advanceTimersByTimeAsync(10);
  });
}

/** Counts the capsule's full-screen holds that are active now. */
function trackFullScreen(setup: Setup) {
  let held = 0;
  const original = setup.market.capsule.holdFullScreen.bind(setup.market.capsule);
  jest.spyOn(setup.market.capsule, 'holdFullScreen').mockImplementation(() => {
    held += 1;
    const release = original();
    return () => {
      held -= 1;
      release();
    };
  });
  return () => held;
}

describe('StocksScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(fixtures.FIXTURE_NOW);
  });

  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('shows one loading element while the list loads, then the rows', async () => {
    // With no answer yet, the request keeps retrying while the stream isn't live.
    const setup = createTestMarket();
    await mountScreen(setup);
    await wait(10);
    expect(screen.getByLabelText('Loading')).toBeOnTheScreen();
    expect(rows()).toEqual([]);

    setup.responses.set('/assets', { assets: [AAPL, MSFT] });
    await wait(1100);
    expect(screen.queryByLabelText('Loading')).not.toBeOnTheScreen();
    expect(rows()).toEqual(['Apple Inc., AAPL', 'Microsoft Corp., MSFT']);
  });

  it('shows the empty view, with a screen-reader action to check again', async () => {
    const setup = createTestMarket({ responses: new Map([['/assets', { assets: [] }]]) });
    await mountScreen(setup);
    await wait(10);
    expect(screen.getByText('No stocks to show')).toBeOnTheScreen();
    expect(screen.getByText('Pull down to check again.')).toBeOnTheScreen();

    const view = screen.getByLabelText('No stocks to show. Pull down to check again.');
    const requests = setup.requests.length;
    await act(async () => {
      fireEvent(view, 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
      await jest.advanceTimersByTimeAsync(10);
    });
    expect(setup.requests.length).toBe(requests + 1);
  });

  it('shows the error view after the retries while connected, hiding the capsule meanwhile', async () => {
    const setup = createTestMarket({ responses: new Map([['/assets', FAILURE]]) });
    const holds = trackFullScreen(setup);
    await mountScreen(setup);
    await goLive(setup);
    await waitLive(setup, 15000);
    expect(screen.getByText("Couldn't load the market")).toBeOnTheScreen();
    expect(screen.getByText('Something went wrong on our side.')).toBeOnTheScreen();
    expect(holds()).toBe(1);
  });

  it('shows placeholders at once on Try again, then the rows once the retry succeeds', async () => {
    const setup = createTestMarket({ responses: new Map([['/assets', FAILURE]]) });
    const holds = trackFullScreen(setup);
    await mountScreen(setup);
    await goLive(setup);
    await waitLive(setup, 15000);

    // The server doesn't answer yet, so the retry is still in flight after the press.
    setup.responses.delete('/assets');
    await act(async () => {
      fireEvent.press(screen.getByText('Try again'));
    });
    expect(screen.getByLabelText('Loading')).toBeOnTheScreen();
    expect(screen.queryByText("Couldn't load the market")).not.toBeOnTheScreen();
    expect(holds()).toBe(0);

    setup.responses.set('/assets', { assets: [AAPL] });
    await waitLive(setup, 3000);
    expect(rows()).toEqual(['Apple Inc., AAPL']);
  });

  it('keeps the order through a refetch, and adopts the server’s on a pull', async () => {
    const setup = createTestMarket({ responses: new Map([['/assets', { assets: [AAPL, MSFT] }]]) });
    await mountScreen(setup);
    await wait(10);
    expect(rows()).toEqual(['Apple Inc., AAPL', 'Microsoft Corp., MSFT']);

    setup.responses.set('/assets', { assets: [MSFT, AAPL] });
    await act(async () => {
      await setup.market.queryClient.invalidateQueries();
      await jest.advanceTimersByTimeAsync(10);
    });
    expect(rows()).toEqual(['Apple Inc., AAPL', 'Microsoft Corp., MSFT']);

    await pull();
    expect(rows()).toEqual(['Microsoft Corp., MSFT', 'Apple Inc., AAPL']);
  });

  it('says "Couldn’t refresh" when a pull fails while the stream is live', async () => {
    const setup = createTestMarket({ responses: new Map([['/assets', { assets: [AAPL] }]]) });
    await mountScreen(setup);
    await goLive(setup);
    await wait(10);

    setup.responses.set('/assets', FAILURE);
    await pull();
    expect(setup.market.capsule.getView().message).toBe('refreshFailed');
    expect(rows()).toEqual(['Apple Inc., AAPL']);
  });

  it('says nothing when a pull fails while the stream isn’t live', async () => {
    const setup = createTestMarket({ responses: new Map([['/assets', { assets: [AAPL] }]]) });
    await mountScreen(setup);
    await wait(10);

    setup.responses.set('/assets', FAILURE);
    await pull();
    expect(setup.market.capsule.getView().message).not.toBe('refreshFailed');
    expect(rows()).toEqual(['Apple Inc., AAPL']);
  });
});
