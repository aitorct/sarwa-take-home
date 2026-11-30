import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { getAnimatedStyle as getAnimatedStyleUntyped } from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import { duration } from '@/ui/motion';
import { darkTheme, lightTheme } from '@/ui/theme';

import { StatusCapsule as AndroidCapsule } from '../StatusCapsule.android';
import { StatusCapsule as IosCapsule } from '../StatusCapsule.ios';
import {
  CAPSULE_TRAVEL,
  type CapsuleContent,
  type StatusCapsuleProps,
} from '../StatusCapsule.types';

// Reanimated's helper is typed for web elements; it reads a test instance's animated style.
const getAnimatedStyle = getAnimatedStyleUntyped as unknown as (
  component: unknown,
) => Record<string, unknown>;

const RECONNECTING: CapsuleContent = {
  key: 'reconnecting',
  mark: 'pulse',
  text: 'Reconnecting…',
  spokenText: 'Reconnecting…',
};
const UNREACHABLE: CapsuleContent = {
  key: 'unreachable',
  mark: 'offline',
  text: "Can't reach the market",
  spokenText: "Can't reach the market. Prices may be out of date.",
};
const LIVE: CapsuleContent = { key: 'live', mark: 'live', text: 'Live', spokenText: 'Live' };

async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

/** The capsule's measured height, as native layout would report it to the view that measures it. */
async function layout(height: number) {
  const measured = screen.getByTestId('capsule-layout', { includeHiddenElements: true });
  await fireEvent(measured, 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 200, height } },
  });
}

it('uses the current Android theme for a newly shown Snackbar and a visible message', async () => {
  const onInsetChange = jest.fn();
  const view = await render(<AndroidCapsule content={undefined} onInsetChange={onInsetChange} />);
  const showMessage = () =>
    view.rerender(<AndroidCapsule content={LIVE} onInsetChange={onInsetChange} />);
  const expectColors = (colors: typeof lightTheme.colors) => {
    expect(screen.getByTestId('capsule-layout')).toHaveStyle({
      backgroundColor: colors.inverseSurface,
    });
    expect(screen.getByText('Live')).toHaveStyle({ color: colors.onInverseSurface });
    expect(screen.getByTestId('capsule-dot')).toHaveStyle({
      backgroundColor: colors.inverseAccent,
    });
  };

  // Unistyles' Jest mock reads the first registered theme and needs an explicit render.
  try {
    StyleSheet.configure({ themes: { dark: darkTheme, light: lightTheme } });
    await showMessage();
    expectColors(darkTheme.colors);
  } finally {
    StyleSheet.configure({ themes: { light: lightTheme, dark: darkTheme } });
  }
  await showMessage();
  expectColors(lightTheme.colors);
});

describe.each([
  ['iOS', IosCapsule],
  ['Android', AndroidCapsule],
])('StatusCapsule on %s', (_platform, StatusCapsule) => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  async function mount(content: CapsuleContent | undefined) {
    const onInsetChange = jest.fn<void, [number]>();
    const view = await render(<StatusCapsule content={content} onInsetChange={onInsetChange} />);
    const update = (next: StatusCapsuleProps['content']) =>
      act(async () =>
        view.rerender(<StatusCapsule content={next} onInsetChange={onInsetChange} />),
      );
    return { onInsetChange, update };
  }

  it('shows each message as one element with its text, its mark and its spoken text', async () => {
    const { update } = await mount(RECONNECTING);
    expect(screen.getByText('Reconnecting…')).toBeOnTheScreen();
    expect(screen.getByTestId('capsule-mark-pulse')).toBeOnTheScreen();

    await update(UNREACHABLE);
    expect(screen.getByText("Can't reach the market")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Can't reach the market. Prices may be out of date."),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('capsule-mark-offline')).toBeOnTheScreen();

    await update(LIVE);
    expect(screen.getByText('Live')).toBeOnTheScreen();
    expect(screen.getByTestId('capsule-mark-live')).toBeOnTheScreen();
  });

  it('renders nothing and writes no inset with no message', async () => {
    const { onInsetChange } = await mount(undefined);
    expect(screen.queryByText('Reconnecting…')).not.toBeOnTheScreen();
    expect(onInsetChange).not.toHaveBeenCalled();
  });

  it('writes its height plus the gap as it enters, and again when its height changes', async () => {
    const { onInsetChange } = await mount(RECONNECTING);
    expect(onInsetChange).not.toHaveBeenCalled();

    await layout(40);
    expect(onInsetChange).toHaveBeenLastCalledWith(48);

    // A swap that wraps the text grows it.
    await layout(60);
    expect(onInsetChange).toHaveBeenLastCalledWith(68);
  });

  it('clears the inset only once its leave has finished', async () => {
    const { onInsetChange, update } = await mount(RECONNECTING);
    await layout(40);
    await wait(duration.standard);

    await update(undefined);
    // It keeps its last message while it leaves.
    expect(screen.getByText('Reconnecting…')).toBeOnTheScreen();
    await wait(duration.standard / 2);
    expect(onInsetChange).not.toHaveBeenCalledWith(0);

    await wait(duration.standard);
    expect(onInsetChange).toHaveBeenLastCalledWith(0);
    expect(screen.queryByText('Reconnecting…')).not.toBeOnTheScreen();
  });

  it('re-enters when a message arrives mid-leave, never clearing the inset', async () => {
    const { onInsetChange, update } = await mount(RECONNECTING);
    await layout(40);
    await wait(duration.standard);

    await update(undefined);
    await wait(duration.standard / 2);
    await update(LIVE);
    await wait(duration.standard * 2);

    expect(onInsetChange).not.toHaveBeenCalledWith(0);
    expect(onInsetChange).toHaveBeenLastCalledWith(48);
    expect(screen.getByText('Live')).toBeOnTheScreen();
  });

  it('fades as it moves, so position and opacity finish together', async () => {
    const { update } = await mount(RECONNECTING);
    await layout(40);
    await wait(1000);
    const capsule = () => getAnimatedStyle(screen.getByLabelText('Reconnecting…'));
    const state = () => {
      const style = capsule();
      const [{ translateY }] = style.transform as [{ translateY: number }];
      return { opacity: Number(style.opacity), travel: translateY / CAPSULE_TRAVEL };
    };
    expect(state()).toEqual({ opacity: 1, travel: 0 });

    await update(undefined);
    let last = 1;
    for (let step = 0; step < 3; step += 1) {
      await wait(duration.standard / 4);
      const { opacity, travel } = state();
      // Mid-flight, and as far down as it is faded: it never stands still while it fades.
      expect(opacity).toBeLessThan(last);
      expect(opacity).toBeGreaterThan(0);
      expect(opacity + travel).toBeCloseTo(1, 2);
      last = opacity;
    }
  });

  it('pulses the connecting dot, and stops when the message changes', async () => {
    const { update } = await mount(RECONNECTING);
    await layout(40);
    const dot = () => screen.getByTestId('capsule-dot');

    const seen = new Set<number>();
    for (let step = 0; step < 6; step += 1) {
      await wait(duration.pulseReconnect / 6);
      seen.add(Math.round(Number(getAnimatedStyle(dot()).opacity) * 100) / 100);
    }
    expect(Math.min(...seen)).toBeLessThan(0.6);
    expect(Math.max(...seen)).toBeGreaterThan(0.9);

    await update({ ...RECONNECTING, key: 'refreshFailed', mark: 'dot', text: "Couldn't refresh" });
    await wait(duration.pulseReconnect);
    expect(getAnimatedStyle(dot()).opacity).toBe(1);
    await wait(duration.pulseReconnect / 3);
    expect(getAnimatedStyle(dot()).opacity).toBe(1);
  });
});
