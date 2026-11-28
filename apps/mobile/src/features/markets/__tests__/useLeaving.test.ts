import { act, renderHook } from '@testing-library/react-native';

import { useLeaving } from '../watchlist/useLeaving';

describe('useLeaving', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('keeps a row leaving until it ends', async () => {
    const { result } = await renderHook(() => useLeaving({ focused: true, timeoutMs: 1000 }));
    await act(async () => result.current.begin('AAPL', 'sliding'));
    expect(result.current.leaving.get('AAPL')).toBe('sliding');
    await act(async () => result.current.end('AAPL'));
    expect(result.current.leaving.size).toBe(0);
  });

  it('moves a row waiting for its menu on to sliding out', async () => {
    const { result } = await renderHook(() => useLeaving({ focused: true, timeoutMs: 1000 }));
    await act(async () => {
      result.current.begin('AAPL', 'waiting');
      result.current.exitAfter('AAPL', 250);
    });
    await act(async () => jest.advanceTimersByTime(249));
    expect(result.current.leaving.get('AAPL')).toBe('waiting');
    await act(async () => jest.advanceTimersByTime(1));
    expect(result.current.leaving.get('AAPL')).toBe('exiting');
  });

  it('drops a row that never reports gone after the timeout', async () => {
    const { result } = await renderHook(() => useLeaving({ focused: true, timeoutMs: 1000 }));
    await act(async () => result.current.begin('AAPL', 'exiting'));
    await act(async () => jest.advanceTimersByTime(999));
    expect(result.current.leaving.has('AAPL')).toBe(true);
    await act(async () => jest.advanceTimersByTime(1));
    expect(result.current.leaving.has('AAPL')).toBe(false);
  });

  it('clears every leaving row when the screen blurs', async () => {
    const { result, rerender } = await renderHook(
      ({ focused }: { focused: boolean }) => useLeaving({ focused, timeoutMs: 1000 }),
      { initialProps: { focused: true } },
    );
    await act(async () => {
      result.current.begin('AAPL', 'sliding');
      result.current.begin('MSFT', 'waiting');
      result.current.exitAfter('MSFT', 250);
    });
    await rerender({ focused: false });
    expect(result.current.leaving.size).toBe(0);
    // The menu's wait was canceled too.
    await act(async () => jest.advanceTimersByTime(300));
    expect(result.current.leaving.size).toBe(0);
  });
});
