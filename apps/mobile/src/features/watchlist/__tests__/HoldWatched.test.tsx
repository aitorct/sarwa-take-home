import { act, cleanup, render } from '@testing-library/react-native';

import { MarketProvider } from '@/core/market';
import { createTestMarket } from '@/core/market/testing';

import { HoldWatched } from '../HoldWatched';
import { watchlistStore } from '../store';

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
});
