import { act, renderHook } from '@testing-library/react-native';
import { Dimensions, type LayoutChangeEvent } from 'react-native';

import { useEmptyHeight } from '../useEmptyHeight';

// The large title's header and the floating tab bar, in points.
jest.mock('expo-router/react-navigation', () => ({ useHeaderHeight: () => 116 }));
jest.mock('@/ui/overlay', () => ({ useScreenBottomInset: () => 83 }));

function layout(height: number) {
  return { nativeEvent: { layout: { x: 0, y: 0, width: 402, height } } } as LayoutChangeEvent;
}

describe('useEmptyHeight on iOS', () => {
  it('centers the view between the title and the tab bar from the first frame', async () => {
    const { result } = await renderHook(() => useEmptyHeight());
    // The list fills the window, so the height doesn't wait for its layout.
    expect(result.current.height).toBe(Dimensions.get('window').height - 116 - 83);
  });

  it('follows the list’s layout once it arrives', async () => {
    const { result } = await renderHook(() => useEmptyHeight());
    await act(async () => result.current.onLayout(layout(800)));
    expect(result.current.height).toBe(800 - 116 - 83);
  });
});
