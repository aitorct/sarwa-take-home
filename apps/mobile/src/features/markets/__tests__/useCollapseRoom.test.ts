import { act, renderHook } from '@testing-library/react-native';
import type { LayoutChangeEvent } from 'react-native';

import type { ListAppBar } from '@/ui/navigation';

import { useCollapseRoom } from '../useCollapseRoom';

// The bar collapses by 56 dp, from 172 to 116.
const appBar: ListAppBar = {
  heights: { expanded: 172, collapsed: 116 },
  scrollRef: () => () => {},
};
const VIEWPORT = 848;

function layout(height: number) {
  return { nativeEvent: { layout: { x: 0, y: 0, width: 400, height } } } as LayoutChangeEvent;
}

type HookProps = { bar: ListAppBar | undefined; focused: boolean; refreshing: boolean };

async function setup(props: { appBar?: ListAppBar; focused?: boolean; refreshing?: boolean } = {}) {
  const hook = await renderHook(
    ({ bar, focused, refreshing }: HookProps) => useCollapseRoom(bar, { focused, refreshing }),
    {
      initialProps: {
        bar: 'appBar' in props ? props.appBar : appBar,
        focused: props.focused ?? true,
        refreshing: props.refreshing ?? false,
      },
    },
  );
  await act(async () => hook.result.current.onLayout(layout(VIEWPORT)));
  /** Reports the content's height, its room included, as the scroll view would. */
  const content = (own: number) =>
    act(async () => hook.result.current.onContentSizeChange(400, own + hook.result.current.room));
  return { ...hook, content };
}

describe('useCollapseRoom', () => {
  it('gives a list that scrolls less than the collapse the difference', async () => {
    const { result, content } = await setup();
    await content(VIEWPORT + 16);
    expect(result.current.room).toBe(40);
    // Measured again with its room, the content's own height hasn't changed.
    await content(VIEWPORT + 16);
    expect(result.current.room).toBe(40);
  });

  it('gives none to a list that doesn’t scroll, or scrolls the whole collapse', async () => {
    const { result, content } = await setup();
    await content(VIEWPORT - 10);
    expect(result.current.room).toBe(0);
    await content(VIEWPORT + 56);
    expect(result.current.room).toBe(0);
  });

  it('gives none without an app bar', async () => {
    const { result, content } = await setup({ appBar: undefined });
    await content(VIEWPORT + 16);
    expect(result.current.room).toBe(0);
  });

  it('keeps its room while the screen is in view, and measures again once it blurs', async () => {
    const { result, content, rerender } = await setup();
    await content(VIEWPORT + 16);
    // A removal leaves the list too short to scroll: the room holds, so the offset does.
    await content(VIEWPORT - 56);
    expect(result.current.room).toBe(40);
    await rerender({ bar: appBar, focused: false, refreshing: false });
    expect(result.current.room).toBe(0);
  });

  it('measures again during a refresh', async () => {
    const { result, content, rerender } = await setup();
    await content(VIEWPORT + 16);
    await content(VIEWPORT - 56);
    await rerender({ bar: appBar, focused: true, refreshing: true });
    expect(result.current.room).toBe(0);
  });
});
