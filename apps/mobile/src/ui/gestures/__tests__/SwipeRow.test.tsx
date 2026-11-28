import { act, cleanup, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';
import { Presets } from 'react-native-pulsar';
import { getAnimatedStyle } from 'react-native-reanimated';

import { SWIPE } from '../swipeMath';
import { SwipeGroup } from '../SwipeGroup';
import { SwipeRow, type SwipeAction, type SwipeRowProps } from '../SwipeRow';

// The reduced-motion setting, which a test turns on.
let mockReduced = false;
jest.mock('../../motion/preference', () => ({
  ...jest.requireActual('../../motion/preference'),
  useMotionPreference: () => mockReduced,
}));

const WATCH: SwipeAction = { key: 'watch', label: 'Watch', icon: 'watch', feedback: 'toggleOn' };
const UNWATCH: SwipeAction = {
  key: 'unwatch',
  label: 'Unwatch',
  icon: 'unwatch',
  feedback: 'toggleOff',
};

// On iOS, arming plays the selection preset and a commit the light impact.
const threshold = Presets.System.selection as jest.Mock;
const toggle = Presets.System.impactLight as jest.Mock;

type Props = Partial<SwipeRowProps> & { id?: string };

function Row({ id = 'row', ...props }: Props) {
  return (
    <SwipeRow resetKey="AAPL" action={WATCH} onCommit={() => undefined} testID={id} {...props}>
      <Text>AAPL</Text>
    </SwipeRow>
  );
}

async function mount(props: Props = {}) {
  const view = await render(
    <GestureHandlerRootView>
      <Row {...props} />
    </GestureHandlerRootView>,
  );
  const rerender = (next: Props) =>
    view.rerender(
      <GestureHandlerRootView>
        <Row {...next} />
      </GestureHandlerRootView>,
    );
  return { rerender };
}

// Reanimated's types describe its web build, where this helper takes nothing; the native one the
// tests run takes the animated component.
const animatedStyle = getAnimatedStyle as unknown as (component: unknown) => {
  transform: { translateX: number }[];
};

const iconStyleOf = getAnimatedStyle as unknown as (component: unknown) => {
  opacity: number;
  transform: { scale: number }[];
};

/** The action icon's opacity and scale. */
function icon(id = 'row') {
  const style = iconStyleOf(screen.getByTestId(`${id}-icon`, { includeHiddenElements: true }));
  return { opacity: style.opacity, scale: style.transform[0]!.scale };
}

/** The row's offset toward the trailing edge. */
function offset(id = 'row') {
  return animatedStyle(screen.getByTestId(`${id}-row`)).transform[0]!.translateX;
}

/** Runs one gesture step, then a frame, so animated styles and callbacks to React land. */
async function step(run: () => void) {
  await act(async () => {
    run();
    jest.advanceTimersByTime(16);
  });
}

/** Drags the row `travel` points toward the trailing edge, past the activation distance. */
async function drag(travel: number, id = 'row') {
  const pan = createGestureController(id);
  await step(() => {
    pan.begin({ translationX: 0 });
    pan.activate({ translationX: SWIPE.activation });
    pan.update({ translationX: travel });
  });
  return pan;
}

async function wait(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

describe('SwipeRow', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockReduced = false;
    threshold.mockClear();
    toggle.mockClear();
  });

  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('follows the finger after the activation distance, with no jump', async () => {
    await mount();
    await drag(SWIPE.activation + 40);
    expect(offset()).toBe(40);
  });

  it('arms at the threshold with one haptic and commits an armed release with one toggle', async () => {
    const onCommit = jest.fn();
    await mount({ onCommit });
    const pan = await drag(SWIPE.activation + 100);
    expect(threshold).toHaveBeenCalledTimes(1);

    await step(() => pan.end({ translationX: SWIPE.activation + 100, velocityX: 0 }));
    expect(toggle).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(threshold).toHaveBeenCalledTimes(1);

    await wait(600);
    expect(offset()).toBe(0);
  });

  it('plays the threshold haptic again when the swipe disarms below 80', async () => {
    await mount();
    const pan = await drag(SWIPE.activation + 100);
    await step(() => pan.update({ translationX: SWIPE.activation + 79 }));
    expect(threshold).toHaveBeenCalledTimes(2);
  });

  it('fades the icon in once it fits and grows it with the offset, with no step at arming', async () => {
    await mount();
    // Jest's window has a font scale of 2, so the icon draws at the 1.3 cap, about 31 points
    // wide, and starts fading in there.
    const pan = await drag(SWIPE.activation + 36);
    expect(icon().opacity).toBeGreaterThan(0);
    expect(icon().opacity).toBeLessThan(1);
    expect(icon().scale).toBe(1);

    await step(() => pan.update({ translationX: SWIPE.activation + 87 }));
    expect(icon().opacity).toBe(1);
    const before = icon().scale;
    await step(() => pan.update({ translationX: SWIPE.activation + SWIPE.width }));
    // Arming changes the scale only by the last point of growth.
    expect(icon().scale - before).toBeLessThan(0.01);
    expect(icon().scale).toBeCloseTo(1.15);
  });

  it('changes nothing when released before the threshold', async () => {
    const onCommit = jest.fn();
    await mount({ onCommit });
    const pan = await drag(SWIPE.activation + 60);
    await step(() => pan.end({ translationX: SWIPE.activation + 60, velocityX: 0 }));
    expect(onCommit).not.toHaveBeenCalled();
    expect(threshold).not.toHaveBeenCalled();
    expect(toggle).not.toHaveBeenCalled();
  });

  it('springs home with no commit and no toggle when the system cancels an armed swipe', async () => {
    const onCommit = jest.fn();
    await mount({ onCommit });
    const pan = await drag(SWIPE.activation + 100);
    await step(() => pan.cancel({ translationX: SWIPE.activation + 100, velocityX: 0 }));
    expect(onCommit).not.toHaveBeenCalled();
    expect(toggle).not.toHaveBeenCalled();
    await wait(600);
    expect(offset()).toBe(0);
  });

  it('keeps showing the action just taken until the row covers it again', async () => {
    const { rerender } = await mount();
    const pan = await drag(SWIPE.activation + 100);
    await step(() => pan.end({ translationX: SWIPE.activation + 100, velocityX: 0 }));
    // The store's update arrives: the next swipe would unwatch.
    await act(async () => rerender({ action: UNWATCH }));
    expect(screen.getByText('Watch', { includeHiddenElements: true })).toBeOnTheScreen();

    await wait(600);
    expect(screen.getByText('Unwatch', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('shows the next action once a drag catches the row on its way home', async () => {
    const { rerender } = await mount();
    const pan = await drag(SWIPE.activation + 100);
    await step(() => pan.end({ translationX: SWIPE.activation + 100, velocityX: 0 }));
    await act(async () => rerender({ action: UNWATCH }));
    await wait(16);
    expect(offset()).toBeGreaterThan(0);
    expect(screen.getByText('Watch', { includeHiddenElements: true })).toBeOnTheScreen();

    // Caught again before it covers the action: the release would unwatch, so the row says so.
    await drag(SWIPE.activation + 20);
    expect(screen.getByText('Unwatch', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('leaves a return alone when the row re-renders with the same key', async () => {
    const { rerender } = await mount();
    const pan = await drag(SWIPE.activation + 100);
    await step(() => pan.end({ translationX: SWIPE.activation + 100, velocityX: 0 }));
    await wait(16);
    await act(async () => rerender({ action: UNWATCH }));
    expect(offset()).toBeGreaterThan(0);
  });

  it('resets at once, with no animation, when the row is recycled to another stock', async () => {
    const { rerender } = await mount();
    await drag(SWIPE.activation + 100);
    expect(offset()).toBeGreaterThan(SWIPE.width);
    await act(async () => rerender({ resetKey: 'MSFT' }));
    expect(offset()).toBe(0);
  });

  it('slides a removed row out, then calls onExited, and takes no new swipe', async () => {
    const onExited = jest.fn();
    const onCommit = jest.fn();
    await mount({ variant: 'remove', action: UNWATCH, onCommit, onExited });
    const pan = await drag(SWIPE.activation + 100);
    await step(() => pan.end({ translationX: SWIPE.activation + 100, velocityX: 0 }));
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onExited).not.toHaveBeenCalled();

    await wait(400);
    expect(onExited).toHaveBeenCalledTimes(1);
    const after = offset();
    await drag(SWIPE.activation + 30);
    expect(offset()).toBe(after);
  });

  it('under reduced motion, removes at release and returns without a spring', async () => {
    mockReduced = true;
    const onExited = jest.fn();
    await mount({ variant: 'remove', onExited });
    const pan = await drag(SWIPE.activation + 100);
    await step(() => pan.end({ translationX: SWIPE.activation + 100, velocityX: 0 }));
    expect(onExited).toHaveBeenCalledTimes(1);
  });

  it('lets one row of a group swipe at a time', async () => {
    await render(
      <GestureHandlerRootView>
        <SwipeGroup>
          <Row id="first" />
          <Row id="second" resetKey="MSFT" />
        </SwipeGroup>
      </GestureHandlerRootView>,
    );
    const first = await drag(SWIPE.activation + 40, 'first');
    await drag(SWIPE.activation + 40, 'second');
    expect(offset('second')).toBe(0);

    // Once the first row is home, the second may swipe.
    await step(() => first.end({ translationX: SWIPE.activation + 40, velocityX: 0 }));
    await wait(600);
    await drag(SWIPE.activation + 40, 'second');
    expect(offset('second')).toBe(40);
  });
});
