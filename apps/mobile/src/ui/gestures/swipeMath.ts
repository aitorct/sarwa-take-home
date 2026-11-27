// The row swipe's geometry, from docs/design/motion.md, section 4.3. Pure worklets, so the gesture
// runs them on the UI thread and tests run them directly.

export const SWIPE = {
  /** Horizontal travel before the swipe activates; the row's offset subtracts it, so it never jumps. */
  activation: 12,
  /** The action's width: fully shown, and the threshold that arms a release. */
  width: 88,
  /** How far past the action's width the row can move, approached but never reached. */
  overshoot: 20,
  /** How quickly the resistance past the action's width builds. */
  softness: 80,
} as const;

/** The row's offset for a finger's travel toward the trailing edge, in points. */
export function swipeOffset(travel: number): number {
  'worklet';
  const raw = Math.max(0, travel - SWIPE.activation);
  if (raw <= SWIPE.width) return raw;
  return SWIPE.width + SWIPE.overshoot * (1 - Math.exp(-(raw - SWIPE.width) / SWIPE.softness));
}
