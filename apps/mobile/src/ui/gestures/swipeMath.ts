// The row swipe's geometry and rules, from docs/design/motion.md, section 4.3, and plan 006,
// Decision 6. Pure worklets, so the gesture runs them on the UI thread and tests run them directly.

export const SWIPE = {
  /** Horizontal travel before the swipe activates; the row's offset subtracts it, so it never jumps. */
  activation: 12,
  /** The action's width: fully shown, and the offset that arms a release. */
  width: 88,
  /** Below this offset an armed swipe disarms, so a finger trembling at the threshold can't flicker. */
  disarm: 80,
  /** How far past the action's width the row can move, approached but never reached. */
  overshoot: 20,
  /** How quickly the resistance past the action's width builds. */
  softness: 80,
} as const;

/** The share of the overshoot the resistance can reach: all but a millionth. */
const MAX_RESISTANCE = 1 - 1e-6;

/** A finger's horizontal travel toward the trailing edge: positive toward it in either direction. */
export function towardTrailing(translationX: number, rtl: boolean): number {
  'worklet';
  return rtl ? -translationX : translationX;
}

/** The row's offset for a finger's travel toward the trailing edge, in points. */
export function swipeOffset(travel: number): number {
  'worklet';
  const raw = Math.max(0, travel - SWIPE.activation);
  if (raw <= SWIPE.width) return raw;
  // Floating point would round the resistance up to the full overshoot after about 3,000 points of
  // travel, so it stops a millionth short, past any travel a screen allows.
  const resistance = Math.min(1 - Math.exp(-(raw - SWIPE.width) / SWIPE.softness), MAX_RESISTANCE);
  return SWIPE.width + SWIPE.overshoot * resistance;
}

/**
 * The travel that gives `offset`, the inverse of `swipeOffset`, so a row caught mid-return resumes
 * from where it is, inverting the resistance above the action's width.
 */
export function swipeTravel(offset: number): number {
  'worklet';
  if (offset <= 0) return SWIPE.activation;
  if (offset <= SWIPE.width) return offset + SWIPE.activation;
  // The resistance never reaches the overshoot; a value at it maps to a very long travel.
  const past = Math.min((offset - SWIPE.width) / SWIPE.overshoot, MAX_RESISTANCE);
  return SWIPE.activation + SWIPE.width - SWIPE.softness * Math.log(1 - past);
}

/** Whether a swipe is armed at `offset`, given whether it was: armed at the width, kept above 80. */
export function nextArmed(armed: boolean, offset: number): boolean {
  'worklet';
  return armed ? offset >= SWIPE.disarm : offset >= SWIPE.width;
}

/**
 * The row's velocity at release, for the return spring: the finger's velocity toward the trailing
 * edge times how far the row moves per point of travel there, kept only when it points home.
 * Velocity away from home would carry the row past its limit.
 */
export function releaseVelocity(fingerVelocity: number, travel: number): number {
  'worklet';
  const raw = travel - SWIPE.activation;
  const slope =
    raw <= 0
      ? 0
      : raw <= SWIPE.width
        ? 1
        : (SWIPE.overshoot / SWIPE.softness) * Math.exp(-(raw - SWIPE.width) / SWIPE.softness);
  return Math.min(0, fingerVelocity * slope);
}

/** What a swipe's end does: commit only on an armed release, never on a cancel. */
export function releaseCommits(armed: boolean, canceled: boolean): boolean {
  'worklet';
  return armed && !canceled;
}
