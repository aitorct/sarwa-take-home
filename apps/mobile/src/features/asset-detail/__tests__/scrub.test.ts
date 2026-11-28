import { nearestIndex } from '../chart/scrub';

describe('nearestIndex', () => {
  const xs = [0, 10, 20, 30, 40];

  it('finds the nearest point, the earlier one at a tie', () => {
    expect(nearestIndex(xs, 0)).toBe(0);
    expect(nearestIndex(xs, 14)).toBe(1);
    expect(nearestIndex(xs, 15)).toBe(1);
    expect(nearestIndex(xs, 16)).toBe(2);
    expect(nearestIndex(xs, 39)).toBe(4);
  });

  it('clamps a finger beyond either end', () => {
    expect(nearestIndex(xs, -50)).toBe(0);
    expect(nearestIndex(xs, 500)).toBe(4);
  });

  it('has nothing to match before the points are known', () => {
    expect(nearestIndex([], 10)).toBe(-1);
  });
});
