import { describe, expect, it } from 'vitest';

import { RANGE_IDS, RANGES, SPARKLINE_STEP_MS } from './history.ts';

describe('RANGES', () => {
  it('has a window and step for every range', () => {
    expect(Object.keys(RANGES)).toEqual([...RANGE_IDS]);
  });

  it('steps each divide the next, so overlapping ranges share their points', () => {
    const steps = RANGE_IDS.map((range) => RANGES[range].step);
    steps.slice(1).forEach((step, index) => {
      expect(step % steps[index]!).toBe(0);
    });
  });

  it('windows hold a whole number of steps, except 5Y, which ends on a different weekday', () => {
    for (const range of RANGE_IDS) {
      const { window, step } = RANGES[range];
      if (range === '5Y') continue;
      expect(window % step).toBe(0);
    }
  });

  it('puts the sparkline on the 1D grid', () => {
    expect(SPARKLINE_STEP_MS % RANGES['1D'].step).toBe(0);
  });
});
