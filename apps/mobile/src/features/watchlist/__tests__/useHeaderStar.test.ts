// What the detail header's star needs on both platforms, and all that iOS's system toolbar button
// runs: the label names the stock, a press toggles the store, and each press plays one toggle
// haptic that matches the store, even for a second press before the next render.
import { act, renderHook } from '@testing-library/react-native';

import { initI18n } from '@/core/i18n';
import { onFeedbackPlayed } from '@/ui/motion';

import { watchlistCatalogs } from '..';
import { watchlistStore } from '../store';
import { useHeaderStar } from '../useHeaderStar';

initI18n({ watchlist: watchlistCatalogs });

describe('useHeaderStar', () => {
  let played: string[];
  let stop: () => void;

  beforeEach(() => {
    watchlistStore.setState({ ids: [] });
    played = [];
    stop = onFeedbackPlayed((entry) => played.push(entry.name));
  });

  afterEach(() => stop());

  it('names the stock and toggles the watchlist with one haptic per press', async () => {
    const { result } = await renderHook(() => useHeaderStar('AAPL', 'Apple Inc.'));
    expect(result.current.label).toBe('Add Apple Inc. to Watchlist');

    await act(async () => result.current.toggle());
    expect(watchlistStore.getState().ids).toEqual(['AAPL']);
    expect(result.current.watched).toBe(true);
    expect(result.current.label).toBe('Remove Apple Inc. from Watchlist');

    await act(async () => result.current.toggle());
    expect(watchlistStore.getState().ids).toEqual([]);
    expect(played).toEqual(['toggleOn', 'toggleOff']);
  });

  it('picks each haptic from the store, so two presses before a render play on, then off', async () => {
    const { result } = await renderHook(() => useHeaderStar('AAPL', 'Apple Inc.'));
    // The same render's press, twice, as two quick taps would before the next render.
    const { toggle } = result.current;
    await act(async () => {
      toggle();
      toggle();
    });
    expect(watchlistStore.getState().ids).toEqual([]);
    expect(played).toEqual(['toggleOn', 'toggleOff']);
  });
});
