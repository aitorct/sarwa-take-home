import { weekLine } from '../preview/weekLine';

const HOUR = 3_600_000;
const history = [
  { ts: 0, price: '100.00' },
  { ts: HOUR, price: '101.00' },
  { ts: 2 * HOUR, price: '99.50' },
];

describe('weekLine', () => {
  it('appends the live price after the last point', () => {
    const week = weekLine(history, { price: '102.00', changedAt: 2 * HOUR + 5_000 });
    expect(week?.points).toEqual([
      { ts: 0, value: 100 },
      { ts: HOUR, value: 101 },
      { ts: 2 * HOUR, value: 99.5 },
      { ts: 2 * HOUR + 5_000, value: 102 },
    ]);
  });

  it('gives an older live price to the last point, so the line never runs backward', () => {
    const week = weekLine(history, { price: '99.75', changedAt: HOUR });
    expect(week?.points).toEqual([
      { ts: 0, value: 100 },
      { ts: HOUR, value: 101 },
      { ts: 2 * HOUR, value: 99.75 },
    ]);
  });

  it('measures the change from the week’s first point to the live price', () => {
    expect(weekLine(history, { price: '103.10', changedAt: 3 * HOUR })?.ratio).toBe('0.031');
    expect(weekLine(history, { price: '100.00', changedAt: 3 * HOUR })?.ratio).toBe('0');
    expect(weekLine(history, { price: '97.50', changedAt: 3 * HOUR })?.ratio).toBe('-0.025');
  });

  it('keeps four-decimal prices exact', () => {
    const cents = [
      { ts: 0, price: '0.1234' },
      { ts: HOUR, price: '0.1250' },
    ];
    expect(weekLine(cents, { price: '0.1357', changedAt: 2 * HOUR })?.ratio).toBe(
      '0.09967585089141004862',
    );
  });

  it('draws a flat week as a flat line', () => {
    const flat = [
      { ts: 0, price: '50.00' },
      { ts: HOUR, price: '50.00' },
    ];
    const week = weekLine(flat, { price: '50.00', changedAt: 2 * HOUR });
    expect(week?.points.map((point) => point.value)).toEqual([50, 50, 50]);
    expect(week?.ratio).toBe('0');
  });

  it('has nothing to draw without a history', () => {
    expect(weekLine([], { price: '1.00', changedAt: 0 })).toBeUndefined();
  });
});
