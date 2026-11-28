import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import { Presets } from 'react-native-pulsar';

import { initI18n } from '@/core/i18n';
import { HeaderStar, watchlistCatalogs, watchlistStore } from '@/features/watchlist';

// The toggle haptic on iOS, which Jest runs as: impactLight for both toggles.
const toggle = Presets.System.impactLight as jest.Mock;

initI18n({ watchlist: watchlistCatalogs });

describe('the header star', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    watchlistStore.setState({ ids: [] });
    toggle.mockClear();
  });

  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('toggles the watchlist, with one toggle haptic per press and a label naming the stock', async () => {
    await render(<HeaderStar id="AAPL" name="Apple Inc." />);

    await act(async () => fireEvent.press(screen.getByLabelText('Add Apple Inc. to Watchlist')));
    expect(toggle).toHaveBeenCalledTimes(1);
    expect(watchlistStore.getState().ids).toEqual(['AAPL']);
    expect(screen.getByLabelText('Remove Apple Inc. from Watchlist')).toBeOnTheScreen();

    await act(async () =>
      fireEvent.press(screen.getByLabelText('Remove Apple Inc. from Watchlist')),
    );
    expect(watchlistStore.getState().ids).toEqual([]);
    expect(toggle).toHaveBeenCalledTimes(2);
  });

  it('switches at once, with no haptic, when the stock is watched elsewhere', async () => {
    await render(<HeaderStar id="AAPL" name="Apple Inc." />);
    await act(async () => watchlistStore.setState({ ids: ['AAPL'] }));
    expect(screen.getByLabelText('Remove Apple Inc. from Watchlist')).toBeOnTheScreen();
    expect(toggle).not.toHaveBeenCalled();
  });
});
