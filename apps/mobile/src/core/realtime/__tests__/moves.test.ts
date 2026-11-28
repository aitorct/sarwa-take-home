import type { Quote } from '@markets/contracts';

import {
  MOVE_MARGIN,
  MovesTracker,
  NO_LEADERS,
  pickMoves,
  type Leader,
  type Leaders,
  type Mover,
} from '../moves';
import { QuoteStore } from '../QuoteStore';

const HOLD = 5000;
const T0 = 1_795_600_000_000;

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

function quote(id: string, price: string, ts: number): Quote {
  return {
    id,
    price,
    ts,
    reference24h: '100.00',
    reference24hTs: T0 - 24 * 60 * 60 * 1000,
    high24h: '110.00',
    low24h: '90.00',
    volume24h: 1000,
  };
}

describe('MovesTracker', () => {
  function setup() {
    const store = new QuoteStore();
    store.apply(
      [quote('A', '103.15', T0), quote('B', '101.20', T0), quote('C', '97.92', T0)],
      'rest',
    );
    let now = 0;
    const tracker = new MovesTracker(store, ['A', 'B', 'C'], HOLD, () => now);
    const listener = jest.fn();
    // React reads the snapshot before it subscribes.
    tracker.getSnapshot();
    const stop = tracker.subscribe(listener);
    return { store, tracker, listener, stop, setNow: (time: number) => (now = time) };
  }

  it('picks from the quotes on hand at once', () => {
    const { tracker } = setup();
    expect(tracker.getSnapshot()).toEqual({
      rise: { id: 'A', since: 0, instant: true },
      fall: { id: 'C', since: 0, instant: true },
    });
  });

  it('notifies only when a tile changes, after the hold and past the margin', () => {
    const { store, tracker, listener, setNow } = setup();
    setNow(1000);
    store.apply([quote('B', '101.30', T0 + 1000)], 'frame');
    expect(listener).not.toHaveBeenCalled();
    // B passes A within the hold.
    setNow(2000);
    store.apply([quote('B', '104.00', T0 + 2000)], 'frame');
    expect(tracker.getSnapshot().rise?.id).toBe('A');
    expect(listener).not.toHaveBeenCalled();
    // After the hold, B's next tick takes the tile.
    setNow(HOLD);
    store.apply([quote('B', '104.01', T0 + HOLD)], 'frame');
    expect(tracker.getSnapshot().rise).toEqual({ id: 'B', since: HOLD, instant: false });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('applies a snapshot at once, within the hold', () => {
    const { store, tracker, setNow } = setup();
    setNow(1000);
    store.apply([quote('B', '103.20', T0 + 1000)], 'snapshot');
    expect(tracker.getSnapshot().rise).toEqual({ id: 'B', since: 1000, instant: true });
  });

  it('compares four-decimal prices by their displayed change', () => {
    const store = new QuoteStore();
    // Against a reference of 1.2345: +3.14%, +3.15% and −2.88% as displayed.
    const at = (id: string, price: string) => ({ ...quote(id, price, T0), reference24h: '1.2345' });
    store.apply([at('A', '1.2733'), at('B', '1.2734'), at('C', '1.1990')], 'rest');
    const tracker = new MovesTracker(store, ['A', 'B', 'C'], HOLD, () => 0);
    expect(tracker.getSnapshot()).toEqual({
      rise: { id: 'B', since: 0, instant: true },
      fall: { id: 'C', since: 0, instant: true },
    });
  });

  it('stops listening when its last subscriber leaves', () => {
    const { store, tracker, listener, stop, setNow } = setup();
    stop();
    setNow(HOLD);
    store.apply([quote('B', '110.00', T0 + HOLD)], 'frame');
    expect(tracker.getSnapshot().rise?.id).toBe('A');
    expect(listener).not.toHaveBeenCalled();
  });
});
