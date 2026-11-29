import { act, cleanup, render, screen } from '@testing-library/react-native';
import {
  getAnimatedStyle,
  makeMutable,
  ReduceMotion,
  withDelay,
  withSpring,
  type EntryAnimationsValues,
} from 'react-native-reanimated';

import { delay, duration } from '@/ui/motion';
import { SPRINGS } from '@/ui/motion/tokens';

import { markRowStar, resetRowStarMarks } from '../rowStarMotion';
import { watchlistStore } from '../store';
import { starEntrance, STAR_SMALL, WatchedStar } from '../WatchedStar';

let mockReduced = false;
jest.mock('@/ui/motion/preference', () => ({
  ...jest.requireActual('@/ui/motion/preference'),
  useMotionPreference: () => mockReduced,
}));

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

const styleOf = getAnimatedStyle as unknown as (node: ReturnType<typeof leaving>) => {
  opacity: number;
  transform: [{ scale: number }];
};

describe('WatchedStar', () => {
  beforeEach(() => {
    mockReduced = false;
    jest.useFakeTimers();
    watchlistStore.setState({ ids: [] });
    resetRowStarMarks();
  });

  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('switches at once when another control changes the stock', async () => {
    await render(<WatchedStar id="AAPL" />);
    expect(star()).toBeNull();

    await act(async () => watchlistStore.getState().add('AAPL'));
    expect(star()).not.toBeNull();

    await act(async () => watchlistStore.getState().remove('AAPL'));
    expect(star()).toBeNull();
    expect(leaving()).toBeNull();
  });

  it('plays the entrance spring and fade backward, then unmounts the star', async () => {
    // Measure the actual entrance at 60 Hz, including its overshoot and settling time.
    const { animations } = starEntrance(false, 0)({} as EntryAnimationsValues);
    const scale = makeMutable(STAR_SMALL);
    const opacity = makeMutable(0);
    scale.value = (animations.transform as [{ scale: number }])[0].scale;
    opacity.value = animations.opacity as number;
    const entering = [{ scale: STAR_SMALL, opacity: 0 }];
    for (let frame = 0; frame < 80; frame++) {
      await wait(16);
      entering.push({ scale: scale.value, opacity: opacity.value });
      if (scale.value === 1 && opacity.value === 1) break;
    }
    expect(entering.at(-1)).toEqual({ scale: 1, opacity: 1 });

    watchlistStore.getState().add('AAPL');
    await render(<WatchedStar id="AAPL" />);
    await act(async () => {
      markRowStar('AAPL', null, 0);
      watchlistStore.getState().remove('AAPL');
    });
    const exiting = [];
    for (let frame = 0; leaving() && frame < 80; frame++) {
      const style = styleOf(leaving());
      exiting.push({ scale: style.transform[0].scale, opacity: style.opacity });
      await wait(16);
    }
    expect(leaving()).toBeNull();
    expect(Math.abs(entering.length - exiting.length)).toBeLessThanOrEqual(3);

    // Pair frames from opposite ends. Each JS sample can straddle a native display frame.
    const reverse = entering.reverse();
    for (const [index, actual] of exiting.entries()) {
      const neighbors = reverse.slice(Math.max(0, index - 2), index + 3);
      expect(
        neighbors.some(
          (sample) =>
            Math.abs(sample.scale - actual.scale) < 0.035 &&
            Math.abs(sample.opacity - actual.opacity) < 0.065,
        ),
      ).toBe(true);
    }
    expect(Math.max(...exiting.map((sample) => sample.scale))).toBeGreaterThan(1.06);
  });

  it('drops a leaving star at once when the row is recycled to another stock', async () => {
    watchlistStore.getState().add('AAPL');
    const view = await render(<WatchedStar id="AAPL" />);
    await act(async () => {
      markRowStar('AAPL', null);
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
      markRowStar('AAPL', null);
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

  it('reverses just the entrance fade under reduced motion', async () => {
    mockReduced = true;
    watchlistStore.getState().add('AAPL');
    await render(<WatchedStar id="AAPL" />);
    await act(async () => {
      markRowStar('AAPL', null, 0);
      watchlistStore.getState().remove('AAPL');
    });
    await wait(80);
    const style = styleOf(leaving());
    expect(style.transform).toEqual([{ scale: 1 }]);
    const enteringOpacity = makeMutable(0);
    enteringOpacity.value = starEntrance(true, 0)({} as EntryAnimationsValues).animations
      .opacity as number;
    await wait(duration.fast - 80);
    expect(style.opacity).toBeCloseTo(enteringOpacity.value, 1);
    await wait(32);
    expect(leaving()).toBeNull();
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

  it.each([false, true])(
    'waits for the menu to close before fading in (reduced: %s)',
    (reduced) => {
      const menuDelay = 330;
      const opacity = makeMutable(0);
      const { animations } = starEntrance(reduced, menuDelay)({} as EntryAnimationsValues);
      opacity.value = animations.opacity as unknown as number;
      jest.advanceTimersByTime(menuDelay - 16);
      expect(opacity.value).toBe(0);
      jest.advanceTimersByTime(200);
      expect(opacity.value).toBe(1);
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
