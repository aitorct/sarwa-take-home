import { formatChange, formatPriceParts } from '@/lib/format/numbers';

import { diffSlots, rollSteps, type DigitSlot, type Slot } from '../diffSlots';

const US = { locale: 'en-US', precision: 2 } as const;
const ES = { locale: 'es-ES', precision: 2 } as const;

function digits(slots: Slot[]): Record<string, number> {
  return Object.fromEntries(
    slots.filter((slot): slot is DigitSlot => slot.kind === 'digit').map((s) => [s.key, s.steps]),
  );
}

function entering(slots: Slot[]): string[] {
  return slots.filter((slot) => slot.entering).map((slot) => slot.key);
}

describe('rollSteps', () => {
  it.each([
    [3, 4, 'up', 1],
    [9, 0, 'up', 1],
    [4, 3, 'down', -1],
    [0, 9, 'down', -1],
    [2, 7, 'up', 5],
    [7, 2, 'down', -5],
    [5, 5, 'up', 0],
    [1, 8, 'none', 0],
  ] as const)('%s to %s rolling %s takes %s', (from, to, mode, steps) => {
    expect(rollSteps(from, to, mode)).toBe(steps);
  });

  it('takes the shortest way, never more than five places, on a scrub release', () => {
    for (let from = 0; from < 10; from += 1) {
      for (let to = 0; to < 10; to += 1) {
        const steps = rollSteps(from, to, 'shortest');
        expect(Math.abs(steps)).toBeLessThanOrEqual(5);
        expect((((from + steps) % 10) + 10) % 10).toBe(to);
      }
    }
  });
});

describe('diffSlots', () => {
  it('rolls nothing when the screen opens', () => {
    const slots = diffSlots(null, formatPriceParts('189.23', US), 'up');
    expect(Object.values(digits(slots))).toEqual([0, 0, 0, 0, 0]);
    expect(entering(slots)).toEqual([]);
  });

  it('rolls nothing for an equal string', () => {
    const parts = formatPriceParts('189.23', US);
    const slots = diffSlots(parts, formatPriceParts('189.23', US), 'up');
    expect(Object.values(digits(slots)).every((steps) => steps === 0)).toBe(true);
    expect(entering(slots)).toEqual([]);
  });

  it('rolls only the changed digit on a tick, in its direction', () => {
    const up = diffSlots(formatPriceParts('189.23', US), formatPriceParts('189.24', US), 'up');
    expect(digits(up)).toEqual({ i2: 0, i1: 0, i0: 0, f1: 0, f2: 1 });
    const down = diffSlots(formatPriceParts('189.24', US), formatPriceParts('189.23', US), 'down');
    expect(digits(down)).toEqual({ i2: 0, i1: 0, i0: 0, f1: 0, f2: -1 });
  });

  it('wraps like an odometer', () => {
    const slots = diffSlots(formatPriceParts('1.99', US), formatPriceParts('2.00', US), 'up');
    expect(digits(slots)).toEqual({ i0: 1, f1: 1, f2: 1 });
  });

  it('adds a leading digit and a group separator when the count grows, en-US', () => {
    const slots = diffSlots(formatPriceParts('999.99', US), formatPriceParts('1000.01', US), 'up');
    expect(slots.map((slot) => slot.key)).toEqual([
      'currency-before:$',
      'i3',
      'group3:,',
      'i2',
      'i1',
      'i0',
      'decimal-after:.',
      'f1',
      'f2',
    ]);
    expect(entering(slots)).toEqual(['i3', 'group3:,']);
    expect(digits(slots)).toEqual({ i3: 1, i2: 1, i1: 1, i0: 1, f1: 1, f2: 2 });
  });

  it('keys digits by place value, so existing digits keep their slots, es-ES', () => {
    const slots = diffSlots(
      formatPriceParts('9999.99', ES),
      formatPriceParts('10000.01', ES),
      'up',
    );
    // Spain groups only from five digits, so the separator and the leading digit arrive together.
    expect(entering(slots)).toEqual(['i4', 'group3:.']);
    const trailing = slots.filter((slot) => slot.kind === 'static' && !slot.entering);
    expect(trailing.map((slot) => slot.key)).toEqual(
      expect.arrayContaining(['decimal-after:,', 'currency-after:US$']),
    );
  });

  it('removes a digit and a separator when the count shrinks', () => {
    const slots = diffSlots(
      formatPriceParts('1000.01', US),
      formatPriceParts('999.99', US),
      'down',
    );
    expect(slots.some((slot) => slot.key === 'i3' || slot.key === 'group3:,')).toBe(false);
    expect(entering(slots)).toEqual([]);
  });

  it('rolls each slot the shortest way on a scrub release', () => {
    const slots = diffSlots(
      formatPriceParts('189.23', US),
      formatPriceParts('182.29', US),
      'shortest',
    );
    expect(digits(slots)).toEqual({ i2: 0, i1: 0, i0: 3, f1: 0, f2: -4 });
  });

  it('rolls a new slot one place in the direction of the tick', () => {
    const negative = (value: string) => formatChange(value, US).parts;
    const slots = diffSlots(negative('-9.99'), negative('-10.00'), 'down');
    expect(entering(slots)).toEqual(['i1']);
    expect(digits(slots).i1).toBe(-1);
  });

  it('gives repeated glyphs their own keys, such as the spaces in a Spanish compact value', () => {
    const compact = new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'USD',
      notation: 'compact',
      maximumSignificantDigits: 3,
    }).formatToParts(350000000000);
    const slots = diffSlots(null, compact, 'none');
    const keys = slots.map((slot) => slot.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('jumps without rolling for a snapshot', () => {
    const slots = diffSlots(formatPriceParts('189.23', US), formatPriceParts('190.01', US), 'none');
    expect(Object.values(digits(slots)).every((steps) => steps === 0)).toBe(true);
  });
});
