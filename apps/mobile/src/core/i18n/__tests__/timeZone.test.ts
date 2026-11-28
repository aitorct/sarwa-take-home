import { act, renderHook } from '@testing-library/react-native';

let mockZone = 'Europe/Madrid';
jest.mock('expo-localization', () => ({
  getCalendars: () => [{ timeZone: mockZone, uses24hourClock: true }],
}));

// Imported after the mock, so the module reads the mocked calendars.
// eslint-disable-next-line import/first
import { getDeviceTimeZone, refreshDeviceTimeZone, useDeviceTimeZone } from '../timeZone';

describe('useDeviceTimeZone', () => {
  it('reads the zone, and follows a change once the zone is read again', async () => {
    const { result } = await renderHook(() => useDeviceTimeZone());
    expect(result.current).toBe('Europe/Madrid');

    mockZone = 'America/New_York';
    await act(() => refreshDeviceTimeZone());
    expect(result.current).toBe('America/New_York');
    expect(getDeviceTimeZone()).toBe('America/New_York');
  });
});
