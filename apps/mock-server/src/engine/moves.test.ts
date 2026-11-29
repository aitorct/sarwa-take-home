import { describe, expect, it } from 'vitest';
import { quote as fixture } from '@markets/contracts/fixtures';
import {
  MOVE_MARGIN,
  displayedChange,
  NO_LEADERS,
  pickMoves,
  type Leader,
  type Leaders,
  type Mover,
} from './moves.ts';

const HOLD = 5000;

const mover = (id: string, hundredths: number): Mover => ({ id, hundredths });
const leader = (id: string, since = 0): Leader => ({ id, since, instant: false });
const shown = (rise?: string, fall?: string): Leaders => ({
  rise: rise === undefined ? undefined : leader(rise),
  fall: fall === undefined ? undefined : leader(fall),
});

describe('pickMoves', () => {
  it('picks the largest displayed rise and the largest fall', () => {
    const next = pickMoves(
      [mover('A', 120), mover('B', 315), mover('C', -208), mover('D', -50)],
      NO_LEADERS,
      0,
      { holdMs: HOLD },
    );
    expect(next.rise?.id).toBe('B');
    expect(next.fall?.id).toBe('C');
  });

  it('breaks ties by id', () => {
    const next = pickMoves(
      [mover('B', 300), mover('A', 300), mover('Y', -300), mover('X', -300)],
      NO_LEADERS,
      0,
      { holdMs: HOLD },
    );
    expect(next.rise?.id).toBe('A');
    expect(next.fall?.id).toBe('X');
  });

  it('leaves a side empty when no stock rose or fell, counting 0.00% as neither', () => {
    expect(pickMoves([mover('A', 0), mover('B', -12)], NO_LEADERS, 0, { holdMs: HOLD })).toEqual({
      rise: undefined,
      fall: expect.objectContaining({ id: 'B' }),
    });
    expect(pickMoves([mover('A', 0), mover('B', 12)], NO_LEADERS, 0, { holdMs: HOLD })).toEqual({
      rise: expect.objectContaining({ id: 'B' }),
      fall: undefined,
    });
    expect(pickMoves([mover('A', 0)], NO_LEADERS, 0, { holdMs: HOLD })).toEqual(NO_LEADERS);
  });

  it('picks from one stock', () => {
    expect(pickMoves([mover('A', 5)], NO_LEADERS, 0, { holdMs: HOLD }).rise?.id).toBe('A');
  });

  it('keeps the leader through the hold, then hands the tile to a stock past the margin', () => {
    const movers = [mover('B', 315), mover('E', 400)];
    expect(pickMoves(movers, shown('B'), HOLD - 1, { holdMs: HOLD }).rise?.id).toBe('B');
    expect(pickMoves(movers, shown('B'), HOLD, { holdMs: HOLD }).rise).toEqual({
      id: 'E',
      since: HOLD,
      instant: false,
    });
  });

  it('needs a lead of more than the margin, on both sides', () => {
    const at = (rise: number, fall: number) =>
      pickMoves(
        [mover('B', 315), mover('E', 315 + rise), mover('C', -208), mover('F', -208 - fall)],
        shown('B', 'C'),
        HOLD,
        { holdMs: HOLD },
      );
    expect(at(MOVE_MARGIN, MOVE_MARGIN)).toMatchObject({ rise: { id: 'B' }, fall: { id: 'C' } });
    expect(at(MOVE_MARGIN + 1, MOVE_MARGIN + 1)).toMatchObject({
      rise: { id: 'E' },
      fall: { id: 'F' },
    });
  });

  it('replaces a leader that leaves its side or the list at once, even within the hold', () => {
    const leftSide = pickMoves([mover('B', -10), mover('E', 40)], shown('B'), 100, {
      holdMs: HOLD,
    });
    expect(leftSide.rise).toEqual({ id: 'E', since: 100, instant: false });
    const leftList = pickMoves([mover('E', 40)], shown('B'), 100, { holdMs: HOLD });
    expect(leftList.rise?.id).toBe('E');
  });

  it('applies a snapshot at once, ignoring the hold and the margin', () => {
    const next = pickMoves([mover('B', 315), mover('E', 316)], shown('B'), 100, {
      holdMs: HOLD,
      instant: true,
    });
    expect(next.rise).toEqual({ id: 'E', since: 100, instant: true });
  });

  it('returns the shown leaders themselves when nothing changes, and is stable when repeated', () => {
    const movers = [mover('B', 315), mover('C', -208), mover('E', 318)];
    const current = shown('B', 'C');
    expect(pickMoves(movers, current, HOLD, { holdMs: HOLD })).toBe(current);
    const once = pickMoves(movers, NO_LEADERS, 0, { holdMs: HOLD });
    expect(pickMoves(movers, once, 0, { holdMs: HOLD })).toBe(once);
  });
});

it.each([
  ['100.005', '100.000', 1],
  ['99.995', '100.000', -1],
  ['99.996', '100.000', 0],
  ['99.999', '0.000', 0],
])('rounds the displayed change for %s against %s', (price, base, expected) => {
  expect(displayedChange({ ...fixture, price: String(price), reference24h: String(base) })).toBe(
    expected,
  );
});
