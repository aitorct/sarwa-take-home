// When a scrub crosses the range's high or low, for the boundary haptic, as docs/design/motion.md,
// section 4.6, defines it. Pure and a worklet, so the scrub's gesture calls it on the UI thread.

/** Whether each extreme can fire: one disarms when it fires and re-arms once the cursor leaves. */
export type Armed = Readonly<{ high: boolean; low: boolean }>;

/** Both extremes armed, as a scrub starts. */
export const ARMED: Armed = { high: true, low: true };

/** How many series points the cursor moves away from an extreme before it can fire again. */
export const BOUNDARY_REARM = 2;

function reached(previous: number, next: number, target: number): boolean {
  'worklet';
  return (previous < target && next >= target) || (previous > target && next <= target);
}

/**
 * Whether moving the matched point from `previous` to `next` fires the boundary haptic, and the
 * armed state after it. The point a scrub lands on, passed with `previous` at -1, never fires, and
 * an extreme it lands on or beside stays disarmed until the cursor moves away, so a finger's
 * jitter there never fires;
 * reaching or passing an armed extreme fires; crossing both in one move fires once; a flat series,
 * whose high and low are the same point, never fires.
 */
export function boundaryCrossed(
  previous: number,
  next: number,
  highIndex: number,
  lowIndex: number,
  armed: Armed,
): { fire: boolean; armed: Armed } {
  'worklet';
  const nextArmed = {
    high: armed.high || Math.abs(next - highIndex) >= BOUNDARY_REARM,
    low: armed.low || Math.abs(next - lowIndex) >= BOUNDARY_REARM,
  };
  if (previous < 0) {
    return {
      fire: false,
      armed: {
        high: Math.abs(next - highIndex) >= BOUNDARY_REARM,
        low: Math.abs(next - lowIndex) >= BOUNDARY_REARM,
      },
    };
  }
  if (highIndex === lowIndex || previous === next) {
    return { fire: false, armed: nextArmed };
  }
  const high = armed.high && reached(previous, next, highIndex);
  const low = armed.low && reached(previous, next, lowIndex);
  return {
    fire: high || low,
    // An extreme that fired stays disarmed until the cursor is far enough from it, which a jump
    // past it already is.
    armed: {
      high: high ? Math.abs(next - highIndex) >= BOUNDARY_REARM : nextArmed.high,
      low: low ? Math.abs(next - lowIndex) >= BOUNDARY_REARM : nextArmed.low,
    },
  };
}

/**
 * Whether a scrub haptic may play at `now`, at least `interval` milliseconds after the last one at
 * `lastAt`. `scrubStart` and `scrubBoundary` share the gate; a crossing it refuses is dropped, never
 * delayed, and still disarms its extreme.
 */
export function hapticAllowed(now: number, lastAt: number | undefined, interval: number): boolean {
  'worklet';
  return lastAt === undefined || now - lastAt >= interval;
}
