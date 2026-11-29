import * as fixtures from '@markets/contracts/fixtures';
import { router, Stack, useIsFocused } from 'expo-router';
import { act, cleanup, renderRouter, screen } from 'expo-router/testing-library';
import { use, type ReactNode } from 'react';
import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import type { ListedAsset } from '@/core/api';
import { initI18n } from '@/core/i18n';
import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';
import { useQuoteSubscription } from '@/core/realtime';
import { watchlistCatalogs } from '@/features/watchlist';

import { marketsCatalogs } from '../index';
import { RowMenuProvider } from '../menu/RowMenuProvider';
import { BiggestMoves } from '../moves/BiggestMoves';
import { StockList } from '../StockList';
import {
  RetainedStocksQuotes,
  StocksViewportContext,
  StocksViewportProvider,
  Viewport,
} from '../viewport';

initI18n({ markets: marketsCatalogs, watchlist: watchlistCatalogs });

// Legend List reports visible rows from native layout, which Jest doesn't run, so the test
// reports them through the callback the list hands it.
const mockFrames = {
  AAPL: { top: 230, bottom: 290 },
  MSFT: { top: 290, bottom: 350 },
  NVDA: { top: 350, bottom: 410 },
};
const mockList: {
  onViewableItemsChanged?: (info: { viewableItems: unknown[] }) => void;
  onLayoutChanged?: () => void;
} = {};
jest.mock('@legendapp/list/react-native', () => {
  const { createElement, use, useLayoutEffect } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    LegendList: (props: {
      ref: (list: unknown) => unknown;
      ListHeaderComponent: ReactNode;
      onViewableItemsChanged: (info: { viewableItems: unknown[] }) => void;
    }) => {
      const viewport = use(jest.requireActual('../viewport').ViewportContext);
      const { ref, onViewableItemsChanged } = props;
      useLayoutEffect(() => {
        ref({
          getNativeScrollRef: () => ({ getBoundingClientRect: () => ({ top: 0, bottom: 800 }) }),
        });
        const stops = Object.entries(mockFrames).map(([id, rect]) =>
          viewport.observe(id, { getBoundingClientRect: () => rect }),
        );
        mockList.onLayoutChanged = viewport.schedule;
        return () => stops.forEach((stop) => stop());
      }, [viewport, ref]);
      mockList.onViewableItemsChanged = onViewableItemsChanged;
      return createElement(View, null, props.ListHeaderComponent);
    },
  };
});

const { quote: _quote, ...apple } = fixtures.assetListItem;
const AAPL: ListedAsset = apple;
const MSFT: ListedAsset = { ...apple, id: 'MSFT', symbol: 'MSFT', name: 'Microsoft Corp.' };
const NVDA: ListedAsset = { ...apple, id: 'NVDA', symbol: 'NVDA', name: 'NVIDIA' };
const assets = [
  AAPL,
  MSFT,
  NVDA,
  { ...apple, id: 'KO', symbol: 'KO' },
  { ...apple, id: 'DIS', symbol: 'DIS', name: 'Disney' },
];

function List({ withMovers = false }: { withMovers?: boolean }) {
  const sharedViewport = use(StocksViewportContext);
  return (
    <StockList
      assets={assets}
      sharedViewport={sharedViewport}
      header={withMovers ? <BiggestMoves assets={assets} layout={undefined} /> : undefined}
      shimmer="stopped"
      refreshing={false}
      onRefresh={() => {}}
    />
  );
}

function Watchlist() {
  const focused = useIsFocused();
  useQuoteSubscription(['MSFT', 'KO'], focused);
  return focused ? <RetainedStocksQuotes market={assets} /> : null;
}

async function mount(withMovers = false, initialUrl = '/') {
  const setup = createTestMarket();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <GestureHandlerRootView>
      <MarketProvider market={setup.market}>
        <StocksViewportProvider>
          <RowMenuProvider>{children}</RowMenuProvider>
        </StocksViewportProvider>
      </MarketProvider>
    </GestureHandlerRootView>
  );
  await renderRouter(
    {
      _layout: () => <Stack />,
      index: () => <List withMovers={withMovers} />,
      other: () => <Text>Other</Text>,
      watchlist: Watchlist,
    },
    { initialUrl, wrapper },
  );
  return setup;
}

/** Reports `assets` as the rows on screen, as Legend List does while scrolling. */
async function show(...assets: ListedAsset[]) {
  await act(async () => {
    mockList.onViewableItemsChanged?.({
      viewableItems: assets.map((asset) => ({ item: { kind: 'asset', asset } })),
    });
  });
}

describe('StockList', () => {
  beforeEach(() => jest.useFakeTimers());

  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('coalesces visible row changes within the viewport sampling window', async () => {
    const { market } = await mount();
    await show(AAPL);
    await act(async () => jest.advanceTimersByTime(250));
    expect(market.store.heldIds().sort()).toEqual(['AAPL', 'MSFT']);

    // A change within the window waits for it, so a fling doesn't re-render the list each frame.
    await show(NVDA);
    expect(market.store.heldIds().sort()).toEqual(['AAPL', 'MSFT']);
    await act(async () => {
      jest.advanceTimersByTime(250);
    });
    expect(market.store.heldIds().sort()).toEqual(['KO', 'MSFT', 'NVDA']);
  });

  it('shares a wire subscription between a row and a tile and releases the last visible owner', async () => {
    const rise = { top: 130, bottom: 200 };
    const tiles = new Map([
      ['@tile/rise', rise],
      ['@tile/fall', { top: 130, bottom: 200 }],
    ]);
    const observe = Viewport.prototype.observe;
    jest.spyOn(Viewport.prototype, 'observe').mockImplementation(function (
      this: Viewport,
      key,
      node,
    ) {
      const tile = tiles.get(key);
      return observe.call(this, key, tile ? { getBoundingClientRect: () => tile } : node);
    });
    const { sockets } = await mount(true);
    const socket = sockets.latest();
    const settle = () => act(async () => jest.advanceTimersByTime(250));
    await act(async () => {
      socket.open();
      socket.receive({ v: 1, type: 'heartbeat', ts: Date.now(), topics: ['biggest_moves'] });
    });
    await show(AAPL);
    await settle();
    await settle();
    const topic = socket.sent.find((message) => message.type === 'subscribe_biggest_moves')!;
    await act(async () => {
      socket.receive({
        v: 1,
        type: 'biggest_moves',
        requestId: topic.requestId,
        kind: 'snapshot',
        rise: 'AAPL',
        fall: 'DIS',
      });
    });
    await settle();
    const subscribed = () =>
      socket.sent.flatMap((message) => (message.type === 'subscribe' ? message.ids : []));
    const unsubscribed = () =>
      socket.sent.flatMap((message) => (message.type === 'unsubscribe' ? message.ids : []));
    expect(subscribed().sort()).toEqual(['AAPL', 'DIS', 'MSFT']);
    await show(NVDA);
    await settle();
    await settle();
    expect(subscribed().sort()).toEqual(['AAPL', 'DIS', 'KO', 'MSFT', 'NVDA']);
    expect(unsubscribed()).toEqual([]);
    rise.top = -90;
    rise.bottom = -20;
    mockList.onLayoutChanged?.();
    await settle();
    await settle();
    expect(unsubscribed()).toEqual(['AAPL']);
    expect(socket.sent.some((message) => message.type === 'unsubscribe_biggest_moves')).toBe(false);

    // Only the fall tile was showing when we left Stocks. A replacement fall still changes
    // the retained quotes, and the off-screen rise adds nothing.
    await act(async () => router.push('/watchlist'));
    await settle();
    expect(unsubscribed()).toEqual(['AAPL']);
    await act(async () => {
      socket.receive({
        v: 1,
        type: 'biggest_moves',
        requestId: topic.requestId,
        kind: 'update',
        rise: 'AAPL',
        fall: 'KO',
      });
    });
    await settle();
    expect(unsubscribed()).toEqual(['AAPL', 'DIS']);
    expect(subscribed().filter((id) => id === 'AAPL')).toHaveLength(1);
  });

  it('releases the visible rows when its screen loses focus', async () => {
    const { market } = await mount();
    await show(AAPL, MSFT);
    await act(async () => jest.advanceTimersByTime(250));
    expect(market.store.heldIds().sort()).toEqual(['AAPL', 'MSFT', 'NVDA']);

    await act(async () => {
      // A route of this test's own router, which the app's typed routes don't list.
      router.push('/other' as never);
      jest.advanceTimersByTime(500);
    });
    expect(screen).toHavePathname('/other');
    expect(market.store.heldIds()).toEqual([]);
  });

  it('keeps the last Stocks window on Watchlist and gives detail sole ownership', async () => {
    const { sockets } = await mount();
    const socket = sockets.latest();
    await act(async () => socket.open());
    await show(AAPL);
    const settle = () => act(async () => jest.advanceTimersByTime(250));
    await settle();
    await settle();
    const quoteMessages = () =>
      socket.sent
        .filter((message) => message.type === 'subscribe' || message.type === 'unsubscribe')
        .map(({ type, ids }) => [type, [...ids].sort()]);
    expect(quoteMessages()).toEqual([['subscribe', ['AAPL', 'MSFT']]]);
    await act(async () => router.push('/watchlist'));
    await settle();
    expect(quoteMessages()).toEqual([
      ['subscribe', ['AAPL', 'MSFT']],
      ['subscribe', ['KO']],
    ]);
    await act(async () => router.push('/other' as never));
    await settle();
    expect(quoteMessages().at(-1)).toEqual(['unsubscribe', ['AAPL', 'KO', 'MSFT']]);
    await act(async () => router.back());
    await settle();
    expect(quoteMessages().at(-1)).toEqual(['subscribe', ['AAPL', 'KO', 'MSFT']]);
    await act(async () => router.back());
    await settle();
    expect(quoteMessages().at(-1)).toEqual(['unsubscribe', ['KO']]);
  });

  it('starts directly on Watchlist without inventing a Stocks window', async () => {
    const { market } = await mount(false, '/watchlist');
    expect(market.store.heldIds().sort()).toEqual(['KO', 'MSFT']);
  });
});
