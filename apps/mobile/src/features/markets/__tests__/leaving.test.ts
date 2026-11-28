import { focusTarget } from '../watchlist/focus';
import { sameIds, withLeaving } from '../watchlist/leaving';

describe('withLeaving', () => {
  it('shows the store order when nothing is leaving', () => {
    expect(withLeaving(['A', 'B', 'C'], ['A', 'B', 'C'], new Set())).toEqual(['A', 'B', 'C']);
  });

  it('keeps a leaving id at its place after the store drops it', () => {
    expect(withLeaving(['A', 'B', 'C'], ['A', 'C'], new Set(['B']))).toEqual(['A', 'B', 'C']);
  });

  it('keeps the first and the last rows in place while they leave', () => {
    expect(withLeaving(['A', 'B', 'C'], ['B', 'C'], new Set(['A']))).toEqual(['A', 'B', 'C']);
    expect(withLeaving(['A', 'B', 'C'], ['A', 'B'], new Set(['C']))).toEqual(['A', 'B', 'C']);
  });

  it('keeps several leaving ids in place, side by side or apart', () => {
    expect(withLeaving(['A', 'B', 'C', 'D'], ['A', 'D'], new Set(['B', 'C']))).toEqual([
      'A',
      'B',
      'C',
      'D',
    ]);
    expect(withLeaving(['A', 'B', 'C', 'D'], ['A', 'C'], new Set(['B', 'D']))).toEqual([
      'A',
      'B',
      'C',
      'D',
    ]);
  });

  it('keeps a leaving id in place when another one has gone first', () => {
    const shown = withLeaving(['A', 'B', 'C', 'D'], ['A', 'C'], new Set(['B', 'D']));
    // B has gone; D is still leaving and stays last.
    expect(withLeaving(shown, ['A', 'C'], new Set(['D']))).toEqual(['A', 'C', 'D']);
  });

  it('shows a leaving id that is watched again as a normal row, in the store order', () => {
    expect(withLeaving(['A', 'B', 'C'], ['B', 'A', 'C'], new Set(['B']))).toEqual(['B', 'A', 'C']);
  });

  it('keeps the last row while the store is empty', () => {
    expect(withLeaving(['A'], [], new Set(['A']))).toEqual(['A']);
  });

  it('puts a new id where the store has it, around a leaving one', () => {
    expect(withLeaving(['A', 'B'], ['N', 'A'], new Set(['B']))).toEqual(['N', 'A', 'B']);
  });

  it('ignores a leaving id it never showed', () => {
    expect(withLeaving(['A'], ['A'], new Set(['Z']))).toEqual(['A']);
  });
});

describe('sameIds', () => {
  it('compares ids and order', () => {
    expect(sameIds(['A', 'B'], ['A', 'B'])).toBe(true);
    expect(sameIds(['A', 'B'], ['B', 'A'])).toBe(false);
    expect(sameIds(['A'], ['A', 'B'])).toBe(false);
  });
});

describe('focusTarget', () => {
  it('moves focus to the row that took the removed row’s place', () => {
    expect(focusTarget(['A', 'B', 'C'], 'B', 1)).toBe('C');
    expect(focusTarget(['A', 'C'], 'B', 1)).toBe('C');
  });

  it('moves focus to the row above when the last row went', () => {
    expect(focusTarget(['A', 'B', 'C'], 'C', 2)).toBe('B');
  });

  it('has no row to move to when the list empties', () => {
    expect(focusTarget(['A'], 'A', 0)).toBeUndefined();
    expect(focusTarget([], 'A', 0)).toBeUndefined();
  });
});
