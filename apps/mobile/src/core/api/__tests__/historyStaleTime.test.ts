import { historyRefetchInterval, historyStaleTime } from '../queries';
import { LONG_ABSENCE_MS } from '../queryClient';

const MINUTE = 60_000;

describe('historyStaleTime', () => {
  it('keeps a range fresh for its step, and never less than a long absence', () => {
    expect(historyStaleTime('1D')).toBe(5 * MINUTE);
    expect(historyStaleTime('1D')).toBe(LONG_ABSENCE_MS);
    expect(historyStaleTime('1W')).toBe(30 * MINUTE);
    expect(historyStaleTime('1Y')).toBe(24 * 60 * MINUTE);
  });

  it('refetches a shown range once per step, except 1D, which its tail and reference refresh', () => {
    expect(historyRefetchInterval('1D')).toBe(false);
    expect(historyRefetchInterval('1W')).toBe(30 * MINUTE);
    expect(historyRefetchInterval('5Y')).toBe(7 * 24 * 60 * MINUTE);
  });
});
