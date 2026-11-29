import * as fixtures from '@markets/contracts/fixtures';
import { router, Stack } from 'expo-router';
import { act, cleanup, renderRouter, screen } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import type { ListedAsset } from '@/core/api';
import { initI18n } from '@/core/i18n';
import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';
import { watchlistCatalogs } from '@/features/watchlist';

import { marketsCatalogs } from '../index';
import { StockList } from '../StockList';

initI18n({ markets: marketsCatalogs, watchlist: watchlistCatalogs });

// Legend List reports visible rows from native layout, which Jest doesn't run, so the test
// reports them through the callback the list hands it.
const mockFrames = { AAPL: { top: 230, bottom: 290 }, MSFT: { top: 290, bottom: 350 } };
const mockList: { onViewableItemsChanged?: (info: { viewableItems: unknown[] }) => void } = {};
jest.mock('@legendapp/list/react-native', () => {
  const { createElement, use, useLayoutEffect } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    LegendList: (props: {
      ref: (list: unknown) => unknown;
      onViewableItemsChanged: (info: { viewableItems: unknown[] }) => void;
    }) => {
      const viewport = use(jest.requireActual('../viewport').ViewportContext);
      useLayoutEffect(() => {
        props.ref({
          getNativeScrollRef: () => ({ getBoundingClientRect: () => ({ top: 0, bottom: 800 }) }),
        });
        const stops = Object.entries(mockFrames).map(([id, rect]) =>
          viewport.observe(id, { getBoundingClientRect: () => rect }),
        );
        return () => stops.forEach((stop) => stop());
      }, [viewport, props.ref]);
      mockList.onViewableItemsChanged = props.onViewableItemsChanged;
      return createElement(View);
    },
  };
});

const { quote: _quote, ...apple } = fixtures.assetListItem;
const AAPL: ListedAsset = apple;
const MSFT: ListedAsset = { ...apple, id: 'MSFT', symbol: 'MSFT', name: 'Microsoft Corp.' };

function List() {
  return (
    <StockList assets={[AAPL, MSFT]} shimmer="stopped" refreshing={false} onRefresh={() => {}} />
  );
}

async function mount() {
  const setup = createTestMarket();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <GestureHandlerRootView>
      <MarketProvider market={setup.market}>{children}</MarketProvider>
    </GestureHandlerRootView>
  );
  await renderRouter(
    { _layout: () => <Stack />, index: List, other: () => <Text>Other</Text> },
    { initialUrl: '/', wrapper },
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
    jest.useRealTimers();
  });

  it('holds the visible rows, committing changes at most every 250 ms', async () => {
    const { market } = await mount();
    await show(AAPL);
    await act(async () => jest.advanceTimersByTime(250));
    expect(market.store.heldIds()).toEqual(['AAPL']);

    // A change within the window waits for it, so a fling doesn't re-render the list each frame.
    await show(MSFT);
    expect(market.store.heldIds()).toEqual(['AAPL']);
    await act(async () => {
      jest.advanceTimersByTime(250);
    });
    expect(market.store.heldIds()).toEqual(['MSFT']);
  });

  it('releases the visible rows when its screen loses focus', async () => {
    const { market } = await mount();
    await show(AAPL, MSFT);
    await act(async () => jest.advanceTimersByTime(250));
    expect(market.store.heldIds().sort()).toEqual(['AAPL', 'MSFT']);

    await act(async () => {
      // A route of this test's own router, which the app's typed routes don't list.
      router.push('/other' as never);
      jest.advanceTimersByTime(500);
    });
    expect(screen).toHavePathname('/other');
    expect(market.store.heldIds()).toEqual([]);
  });
});
