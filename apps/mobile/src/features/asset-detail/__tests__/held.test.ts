import { renderHook } from '@testing-library/react-native';

import { useHeld } from '../chart/held';

describe('useHeld', () => {
  it('follows its value, and keeps the last one while the value is undefined', async () => {
    const { result, rerender } = await renderHook(
      ({ value }: { value: string | undefined }) => useHeld(value),
      { initialProps: { value: undefined as string | undefined } },
    );
    expect(result.current).toBeUndefined();
    await rerender({ value: '11:05' });
    expect(result.current).toBe('11:05');
    await rerender({ value: '11:10' });
    expect(result.current).toBe('11:10');
    // The scrub is released: the chip keeps its time while it fades out.
    await rerender({ value: undefined });
    expect(result.current).toBe('11:10');
    // The next scrub shows its own time at once.
    await rerender({ value: '09:40' });
    expect(result.current).toBe('09:40');
  });
});
