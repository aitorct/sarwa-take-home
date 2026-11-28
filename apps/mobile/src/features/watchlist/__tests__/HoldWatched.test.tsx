import { act, cleanup, render } from '@testing-library/react-native';

import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';
import { useQuoteSubscription } from '@/core/realtime';

import { HoldWatched } from '../HoldWatched';
import { watchlistStore } from '../store';

/** Holds `ids` while `active`, as the Stocks list holds its visible rows while focused. */
function VisibleRows({ ids, active = true }: { ids: readonly string[]; active?: boolean }) {
  useQuoteSubscription(ids, active);
  return null;
}

describe('HoldWatched', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    watchlistStore.setState({ ids: [] });
  });

  afterEach(async () => {
    // Unmount while the fake timers still run, as the testing rule asks.
    await cleanup();
    jest.useRealTimers();
  });

  it('holds every watched id while mounted, and releases one once it is unwatched', async () => {
    const { market } = createTestMarket();
    watchlistStore.getState().add('AAPL');
    watchlistStore.getState().add('MSFT');
    await render(
      <MarketProvider market={market}>
        <HoldWatched />
      </MarketProvider>,
    );
    expect(market.store.heldIds().sort()).toEqual(['AAPL', 'MSFT']);

    await act(async () => watchlistStore.getState().remove('AAPL'));
    expect(market.store.heldIds()).toEqual(['MSFT']);

    await act(async () => watchlistStore.getState().add('NVDA'));
    expect(market.store.heldIds().sort()).toEqual(['MSFT', 'NVDA']);
  });

  it('keeps a watched id held while the Stocks list is blurred, and releases it once unwatched', async () => {
    const { market } = createTestMarket();
    watchlistStore.getState().add('AAPL');
    // The root layout's hold, beside Stocks' hold of its visible rows.
    const { rerender } = await render(
      <MarketProvider market={market}>
        <HoldWatched />
        <VisibleRows ids={['AAPL', 'MSFT']} />
      </MarketProvider>,
    );
    expect(market.store.heldIds().sort()).toEqual(['AAPL', 'MSFT']);

    // Stocks blurs, so it lets its rows go; the watched one stays live.
    await rerender(
      <MarketProvider market={market}>
        <HoldWatched />
        <VisibleRows ids={['AAPL', 'MSFT']} active={false} />
      </MarketProvider>,
    );
    expect(market.store.heldIds()).toEqual(['AAPL']);

    await act(async () => watchlistStore.getState().remove('AAPL'));
    expect(market.store.heldIds()).toEqual([]);
  });
});
