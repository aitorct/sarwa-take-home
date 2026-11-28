// The fade from placeholders into rows, as plan 006's test table asks: the rows' placeholder
// overlays stay opaque until the first row lays out and frames flow, are at 0.5 ± 0.05 100 ms into
// the fade and gone at 200 ms. The overlays take their opacity from `fade.progress`. Reanimated's
// test setup runs frames every 16 ms from the start, so the fade starts within a frame of the
// layout; the tolerances allow that frame.
import { act, renderHook } from '@testing-library/react-native';

import type { ListedAsset } from '@/core/api';

import type { RowLayout } from '../row/layout';
import { useFadeIn } from '../skeleton/useFadeIn';

const ASSETS = [{ id: 'AAPL' } as ListedAsset];
// The fade waits for the shared layout; its contents don't matter here.
const LAYOUT = {} as RowLayout;

type Props = { assets: readonly ListedAsset[] | undefined; layout: RowLayout | undefined };

async function mount(initial: Props) {
  return renderHook((props: Props) => useFadeIn(props.assets, props.layout), {
    initialProps: initial,
  });
}

async function wait(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

describe('the fade from placeholders into rows', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('holds the overlays opaque until the first row lays out and the fade starts, then fades them over 200 ms', async () => {
    const { result, rerender } = await mount({ assets: undefined, layout: undefined });
    expect(result.current.phase).toBe('placeholders');

    await act(async () => rerender({ assets: ASSETS, layout: LAYOUT }));
    expect(result.current.fade.active).toBe(true);
    await wait(300);
    expect(result.current.fade.progress.get()).toBe(1);

    await act(async () => result.current.fade.onRowLayout());
    await wait(100);
    expect(Math.abs(result.current.fade.progress.get() - 0.5)).toBeLessThanOrEqual(0.06);
    await wait(116);
    expect(result.current.fade.progress.get()).toBe(0);
    await wait(16);
    expect(result.current.phase).toBe('rows');
    expect(result.current.fade.active).toBe(false);
  });

  it('shows cached rows with no fade', async () => {
    const { result } = await mount({ assets: ASSETS, layout: LAYOUT });
    expect(result.current.phase).toBe('rows');
    expect(result.current.fade.active).toBe(false);
  });

  it('counts each return of the placeholders, as after Try again', async () => {
    const { result, rerender } = await mount({ assets: ASSETS, layout: LAYOUT });
    expect(result.current.returns).toBe(0);
    await act(async () => rerender({ assets: undefined, layout: LAYOUT }));
    expect(result.current.phase).toBe('placeholders');
    expect(result.current.returns).toBe(1);
    expect(result.current.fade.progress.get()).toBe(1);
  });
});
