import { act, cleanup, render, renderHook, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { getAnimatedStyle } from 'react-native-reanimated';

import { SkeletonBlock, SkeletonProvider, useSkeletonBand, type ShimmerState } from '../Skeleton';

// The reduced-motion setting, which a test turns on.
let mockReduced = false;
jest.mock('../../motion/preference', () => ({
  ...jest.requireActual('../../motion/preference'),
  useMotionPreference: () => mockReduced,
}));

// Reanimated's types describe its web build, where this helper takes nothing; the native one the
// tests run takes the animated component.
const animatedStyle = getAnimatedStyle as unknown as (component: unknown) => { opacity: number };

function Blocks({ state, showing }: { state: ShimmerState; showing?: number }) {
  return (
    <SkeletonProvider state={state} showing={showing}>
      <SkeletonBlock width={40} height={12} radius={4} />
    </SkeletonProvider>
  );
}

/** The band's opacity: 0 while nothing sweeps, 1 while it does. */
function band() {
  return animatedStyle(screen.getByTestId('skeleton-band', { includeHiddenElements: true }))
    .opacity;
}

async function wait(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

describe('the skeleton shimmer', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockReduced = false;
  });

  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('waits until loading has lasted 300 ms before the band sweeps', async () => {
    await render(<Blocks state="running" />);
    await wait(250);
    expect(band()).toBe(0);
    await wait(100);
    expect(band()).toBe(1);
  });

  it('fades the band out when the shimmer stops, as while the capsule shows a problem', async () => {
    const view = await render(<Blocks state="running" />);
    await wait(400);
    expect(band()).toBe(1);
    await act(async () => view.rerender(<Blocks state="stopped" />));
    await wait(250);
    expect(band()).toBe(0);
  });

  it('waits 300 ms again when the skeletons show again, as after Try again', async () => {
    const view = await render(<Blocks state="running" />);
    await wait(400);
    // The error view replaces the skeletons, then Try again brings them back.
    await act(async () => view.rerender(<Blocks state="stopped" />));
    await wait(1000);
    await act(async () => view.rerender(<Blocks state="running" showing={1} />));
    await wait(250);
    expect(band()).toBe(0);
    await wait(100);
    expect(band()).toBe(1);
  });

  it('never sweeps under reduced motion', async () => {
    mockReduced = true;
    await render(<Blocks state="running" />);
    await wait(2000);
    expect(band()).toBe(0);
  });

  it('holds still while the screen says nothing is loading', async () => {
    await render(<Blocks state="stopped" />);
    await wait(2000);
    expect(band()).toBe(0);
  });
  it('gives a self-drawn placeholder the same band, sweeping across the screen once running', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <SkeletonProvider state="running">{children}</SkeletonProvider>
    );
    const { result } = await renderHook(() => useSkeletonBand(), { wrapper });
    const sweep = result.current!;
    // Before it runs, the band waits beyond the start edge, unseen.
    expect(sweep.start.get()).toBeLessThanOrEqual(-sweep.width + 1);
    expect(sweep.shown.get()).toBe(0);
    await wait(700);
    expect(sweep.shown.get()).toBe(1);
    expect(sweep.start.get()).toBeGreaterThan(-sweep.width);
  });

  it('gives no band outside a provider, so nothing shimmers there', async () => {
    const { result } = await renderHook(() => useSkeletonBand());
    expect(result.current).toBeNull();
  });
});
