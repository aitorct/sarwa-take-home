import { act, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

type Listener = (enabled: boolean) => void;

const listeners: Listener[] = [];
jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((_event, listener) => {
  listeners.push(listener as Listener);
  return { remove: jest.fn() } as never;
});
jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);

// Loaded after the spies, because the module subscribes to the setting when it loads.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const preference: typeof import('../preference') = require('../preference');
const { reducedMotion, useMotionPreference } = preference;

describe('useMotionPreference', () => {
  it('listens once for the whole app', () => {
    expect(listeners).toHaveLength(1);
  });

  it('updates the hook and the shared value when the setting changes mid-session', async () => {
    const { result } = await renderHook(() => useMotionPreference());
    expect(result.current).toBe(false);

    await act(async () => listeners[0]!(true));
    expect(result.current).toBe(true);
    expect(reducedMotion.get()).toBe(true);

    await act(async () => listeners[0]!(false));
    expect(result.current).toBe(false);
    expect(reducedMotion.get()).toBe(false);
  });
});
