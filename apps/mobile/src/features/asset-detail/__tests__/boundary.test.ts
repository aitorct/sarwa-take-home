import { ARMED, boundaryCrossed, hapticAllowed, type Armed } from '../chart/boundary';

const HIGH = 50;
const LOW = 150;

/** Moves through `indices` from a landing point, returning how many times the haptic fired. */
function fires(indices: readonly number[], high = HIGH, low = LOW): number {
  let armed: Armed = ARMED;
  let count = 0;
  let previous = -1;
  for (const next of indices) {
    const result = boundaryCrossed(previous, next, high, low, armed);
    if (result.fire) count++;
    armed = result.armed;
    previous = next;
  }
  return count;
}

describe('boundaryCrossed', () => {
  it('fires when the cursor reaches the high', () => {
    expect(fires([45, 48, 50])).toBe(1);
  });

  it('fires when a jump passes the low', () => {
    expect(fires([140, 160])).toBe(1);
  });

  it('never fires for the point a scrub lands on', () => {
    expect(fires([HIGH])).toBe(0);
    expect(fires([LOW, LOW])).toBe(0);
  });

  it('never fires for jitter around the point a scrub lands on', () => {
    expect(fires([HIGH, HIGH + 1, HIGH, HIGH - 1, HIGH])).toBe(0);
    expect(fires([HIGH, HIGH + 2, HIGH])).toBe(1);
  });

  it('fires once when one move crosses both', () => {
    expect(fires([10, 200])).toBe(1);
  });

  it('needs the cursor 2 points away before firing again', () => {
    expect(fires([48, 50, 51, 50])).toBe(1);
    expect(fires([48, 50, 52, 50])).toBe(2);
    expect(fires([48, 50, 49, 50])).toBe(1);
  });

  it('fires again after the cursor leaves and comes back the other way', () => {
    expect(fires([40, 60, 40])).toBe(2);
  });

  it('never fires on a flat series, whose high and low are the same point', () => {
    expect(fires([0, 5, 0, 10], 0, 0)).toBe(0);
  });

  it('counts ties at their first occurrence, the index it is given', () => {
    // A tie at 50 and 70 is passed in as 50; reaching 70 alone doesn't fire.
    expect(fires([65, 70, 75])).toBe(0);
  });
});

describe('hapticAllowed', () => {
  it('lets the first haptic play, and the next only after the interval', () => {
    expect(hapticAllowed(1000, undefined, 80)).toBe(true);
    expect(hapticAllowed(1079, 1000, 80)).toBe(false);
    expect(hapticAllowed(1080, 1000, 80)).toBe(true);
  });
});
