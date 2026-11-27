import { feedback } from '../motion';

export type RangeSelectorProps<K extends string = string> = {
  /** The ranges in order, each with its visible label, such as "1W", and spoken label, "1 week". */
  options: readonly { key: K; label: string; spokenLabel: string }[];
  /** The selected range's key. */
  selected: K;
  /** The control's name for screen readers, such as "Chart period". */
  accessibilityLabel: string;
  /** Called once per committed change, never when the selected range is tapped again. */
  onChange: (key: K) => void;
};

/**
 * Commits a tap on a range: a different range plays the `selection` haptic and calls `onChange`,
 * and tapping the selected range does nothing.
 */
export function commitRange<K extends string>(
  key: K,
  selected: K,
  onChange: (key: K) => void,
): void {
  if (key === selected) return;
  feedback.selection.play();
  onChange(key);
}
