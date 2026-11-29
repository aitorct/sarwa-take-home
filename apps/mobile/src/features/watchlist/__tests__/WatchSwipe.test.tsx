import { act, cleanup, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';

import { initI18n } from '@/core/i18n';
import { SWIPE } from '@/ui/gestures';

import { watchlistCatalogs } from '../index';
import { watchlistStore } from '../store';
import { resetRowStarMarks, useRowStarDelay } from '../rowStarMotion';
import { WatchSwipe } from '../WatchSwipe';

initI18n({ watchlist: watchlistCatalogs });

async function swipe() {
  const pan = createGestureController('AAPL');
  await act(async () => {
    pan.begin({ translationX: 0 });
    pan.activate({ translationX: SWIPE.activation });
    pan.update({ translationX: SWIPE.activation + 100 });
    pan.end({ translationX: SWIPE.activation + 100, velocityX: 0 });
    jest.advanceTimersByTime(16);
  });
  // Lets the row return home and switch to its next action.
  await act(async () => {
    jest.advanceTimersByTime(600);
  });
}

function label(text: string) {
  return screen.queryByText(text, { includeHiddenElements: true });
}

describe('WatchSwipe', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    watchlistStore.setState({ ids: [] });
  });

  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('watches a stock, then unwatches it, showing the action each swipe would take', async () => {
    await render(
      <GestureHandlerRootView>
        <WatchSwipe id="AAPL" testID="AAPL">
          <Text>AAPL</Text>
        </WatchSwipe>
      </GestureHandlerRootView>,
    );
    expect(label('Watch')).not.toBeNull();

    await swipe();
    expect(watchlistStore.getState().ids).toEqual(['AAPL']);
    expect(label('Unwatch')).not.toBeNull();

    await swipe();
    expect(watchlistStore.getState().ids).toEqual([]);
    expect(label('Watch')).not.toBeNull();
  });

  it('removes the stock with the remove variant, then reports that the row has left', async () => {
    watchlistStore.getState().add('AAPL');
    const onExited = jest.fn();
    await render(
      <GestureHandlerRootView>
        <WatchSwipe id="AAPL" variant="remove" onExited={onExited} testID="AAPL">
          <Text>AAPL</Text>
        </WatchSwipe>
      </GestureHandlerRootView>,
    );
    expect(label('Remove')).not.toBeNull();

    await swipe();
    expect(watchlistStore.getState().ids).toEqual([]);
    expect(onExited).toHaveBeenCalledTimes(1);
  });

  it('marks a watch for the swiped row’s star only, not the same stock’s star elsewhere', async () => {
    resetRowStarMarks();
    watchlistStore.setState({ ids: [] });
    const inside: boolean[] = [];
    const elsewhere: boolean[] = [];
    function Inside() {
      inside.push(useRowStarDelay('AAPL') !== undefined);
      return null;
    }
    // The same stock's row in the hidden Watchlist, in another row's scope.
    function Elsewhere() {
      elsewhere.push(useRowStarDelay('AAPL') !== undefined);
      return null;
    }
    await render(
      <GestureHandlerRootView>
        <Elsewhere />
        <WatchSwipe id="AAPL" testID="AAPL">
          <Inside />
        </WatchSwipe>
      </GestureHandlerRootView>,
    );
    const pan = createGestureController('AAPL');
    await act(async () => {
      pan.begin({ translationX: 0 });
      pan.activate({ translationX: SWIPE.activation });
      pan.update({ translationX: SWIPE.activation + 100 });
      pan.end({ translationX: SWIPE.activation + 100, velocityX: 0 });
      jest.advanceTimersByTime(16);
    });
    expect(watchlistStore.getState().ids).toEqual(['AAPL']);
    expect(inside).toContain(true);
    expect(elsewhere).not.toContain(true);
  });

  it('marks a watch or unwatch for the star to pop, but not a removal from the Watchlist', async () => {
    resetRowStarMarks();
    watchlistStore.getState().add('AAPL');
    const marks: boolean[] = [];
    // The Stocks row for the stock, mounted in the other tab.
    function Elsewhere() {
      marks.push(useRowStarDelay('AAPL') !== undefined);
      return null;
    }
    await render(
      <GestureHandlerRootView>
        <Elsewhere />
        <WatchSwipe id="AAPL" variant="remove" testID="AAPL">
          <Text>AAPL</Text>
        </WatchSwipe>
      </GestureHandlerRootView>,
    );
    const pan = createGestureController('AAPL');
    await act(async () => {
      pan.begin({ translationX: 0 });
      pan.activate({ translationX: SWIPE.activation });
      pan.update({ translationX: SWIPE.activation + 100 });
      pan.end({ translationX: SWIPE.activation + 100, velocityX: 0 });
      jest.advanceTimersByTime(16);
    });
    expect(watchlistStore.getState().ids).toEqual([]);
    expect(marks).not.toContain(true);
  });
});
