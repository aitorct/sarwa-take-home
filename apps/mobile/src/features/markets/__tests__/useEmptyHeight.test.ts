import { act, renderHook } from '@testing-library/react-native';
import { Dimensions, type LayoutChangeEvent } from 'react-native';

import { useEmptyHeight } from '../useEmptyHeight';

// The header height the native stack reports, which the tests change, and the floating tab bar.
let mockHeader = 116;
jest.mock('expo-router/react-navigation', () => ({ useHeaderHeight: () => mockHeader }));
jest.mock('@/ui/overlay', () => ({ useScreenBottomInset: () => 83 }));

const WINDOW = Dimensions.get('window').height;

function layout(height: number) {
  return { nativeEvent: { layout: { x: 0, y: 0, width: 402, height } } } as LayoutChangeEvent;
}

// The hook remembers the large title's height across mounts, so these run in order, each with a
// larger title than the last.
describe('useEmptyHeight on iOS', () => {
  it('centers the view between the title and the tab bar from the first frame', async () => {
    mockHeader = 116;
    const { result } = await renderHook(() => useEmptyHeight());
    // The list fills the window, so the height doesn't wait for its layout.
    expect(result.current.height).toBe(WINDOW - 116 - 83);
  });

  it('follows the list’s layout once it arrives', async () => {
    mockHeader = 116;
    const { result } = await renderHook(() => useEmptyHeight());
    await act(async () => result.current.onLayout(layout(800)));
    expect(result.current.height).toBe(800 - 116 - 83);
  });

  it('uses the large title’s height on a remounted list’s first frame, from a header that arrived', async () => {
    // Stocks: the stack's default first, then the large title's real height from the native side.
    mockHeader = 106;
    const stocks = await renderHook(() => useEmptyHeight());
    mockHeader = 162;
    await stocks.rerender({});
    expect(stocks.result.current.height).toBe(WINDOW - 162 - 83);

    // Stocks remounts: the stack reports its default again on the first frame, and the
    // view still centers under the large title, so it doesn't move when the real height arrives.
    mockHeader = 106;
    const remounted = await renderHook(() => useEmptyHeight());
    expect(remounted.result.current.height).toBe(WINDOW - 162 - 83);
    mockHeader = 162;
    await remounted.rerender({});
    expect(remounted.result.current.height).toBe(WINDOW - 162 - 83);
  });

  it('follows the compact header after the large title collapses', async () => {
    mockHeader = 106;
    const stocks = await renderHook(() => useEmptyHeight());
    mockHeader = 162;
    await stocks.rerender({});
    mockHeader = 106;
    await stocks.rerender({});
    expect(stocks.result.current.height).toBe(WINDOW - 106 - 83);
  });

  it('uses it too from a list that mounted after its header settled', async () => {
    // Stocks' list mounts with the large title already measured, so its height never changes.
    mockHeader = 170;
    await renderHook(() => useEmptyHeight());

    mockHeader = 106;
    const remounted = await renderHook(() => useEmptyHeight());
    expect(remounted.result.current.height).toBe(WINDOW - 170 - 83);
  });
});
