import { act, cleanup, render, screen } from '@testing-library/react-native';
import {
  makeMutable,
  ReduceMotion,
  withDelay,
  withSpring,
  type EntryAnimationsValues,
} from 'react-native-reanimated';

import { delay } from '@/ui/motion';
import { SPRINGS } from '@/ui/motion/tokens';

import { watchlistStore } from '../store';
import { markSwiped, resetSwipeMarks } from '../swipeMarks';
import { starEntrance, STAR_SMALL, WatchedStar } from '../WatchedStar';

async function wait(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

function star() {
  return screen.queryByTestId('watched-star', { includeHiddenElements: true });
}

function leaving() {
  return screen.queryByTestId('leaving-star', { includeHiddenElements: true });
}

describe('WatchedStar', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    watchlistStore.setState({ ids: [] });
    resetSwipeMarks();
  });

  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('switches at once when the stock is watched or unwatched from anywhere but a swipe', async () => {
    await render(<WatchedStar id="AAPL" />);
    expect(star()).toBeNull();

    await act(async () => watchlistStore.getState().add('AAPL'));
    expect(star()).not.toBeNull();

    await act(async () => watchlistStore.getState().remove('AAPL'));
    expect(star()).toBeNull();
    expect(leaving()).toBeNull();
  });

  it('after a swipe that unwatches, shrinks and fades the star, then unmounts it', async () => {
    watchlistStore.getState().add('AAPL');
    await render(<WatchedStar id="AAPL" />);

    await act(async () => {
      markSwiped('AAPL');
      watchlistStore.getState().remove('AAPL');
    });
    expect(leaving()).not.toBeNull();

    // `delay.starPop`, then `duration.fast`.
    await wait(400);
    expect(leaving()).toBeNull();
  });

  it('drops a leaving star at once when the row is recycled to another stock', async () => {
    watchlistStore.getState().add('AAPL');
    const view = await render(<WatchedStar id="AAPL" />);
    await act(async () => {
      markSwiped('AAPL');
      watchlistStore.getState().remove('AAPL');
    });
    expect(leaving()).not.toBeNull();

    await act(async () => view.rerender(<WatchedStar id="MSFT" />));
    expect(leaving()).toBeNull();
    expect(star()).toBeNull();
  });

  it('pops in after a swipe that watches, from small and clear', async () => {
    await render(<WatchedStar id="AAPL" />);
    await act(async () => {
      markSwiped('AAPL');
      watchlistStore.getState().add('AAPL');
    });
    expect(star()).not.toBeNull();

    const entrance = starEntrance(false)({} as EntryAnimationsValues);
    expect(entrance.initialValues).toEqual({ opacity: 0, transform: [{ scale: STAR_SMALL }] });
  });

  it('only fades in under reduced motion', () => {
    const entrance = starEntrance(true)({} as EntryAnimationsValues);
    expect(entrance.initialValues).toEqual({ opacity: 0, transform: [{ scale: 1 }] });
    expect(entrance.animations.transform).toEqual([{ scale: 1 }]);
  });

  // The plan's peaks: about 1.076 on iOS and 1.056 on Android, each within 0.01.
  it.each([
    ['iOS', SPRINGS.ios.pop, 1.076],
    ['Android', SPRINGS.android.pop, 1.056],
  ] as const)(
    'holds for `delay.starPop`, then springs past 1 once on %s, to its peak, and settles',
    (_platform, pop, expectedPeak) => {
      const scale = makeMutable(STAR_SMALL);
      scale.value = withDelay(
        delay.starPop,
        withSpring(1, { ...pop, reduceMotion: ReduceMotion.Never }),
        ReduceMotion.Never,
      );
      const samples: { at: number; value: number }[] = [];
      for (let at = 16; at <= 1000; at += 16) {
        jest.advanceTimersByTime(16);
        samples.push({ at, value: scale.value });
      }
      const beforeDelay = samples.filter((sample) => sample.at < delay.starPop - 16);
      for (const sample of beforeDelay) expect(sample.value).toBeCloseTo(STAR_SMALL);

      const peak = Math.max(...samples.map((sample) => sample.value));
      expect(Math.abs(peak - expectedPeak)).toBeLessThanOrEqual(0.01);
      expect(samples.at(-1)?.value).toBeCloseTo(1, 2);
    },
  );

  it('is fully opaque 270 ms after the release', () => {
    const opacity = makeMutable(0);
    const { animations } = starEntrance(false)({} as EntryAnimationsValues);
    opacity.value = animations.opacity as unknown as number;
    // 80 ms into the 150 ms fade, it's still fading in.
    jest.advanceTimersByTime(200);
    expect(opacity.value).toBeLessThan(1);
    jest.advanceTimersByTime(70);
    expect(opacity.value).toBe(1);
  });
});
