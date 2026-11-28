// The props both platform buttons take: a filled, prominent button in the brand's accent, for the
// one action a state view offers, such as "Try again"; or a bordered one, for an action inside a
// part of the screen that failed, such as a chart range.

export type ButtonProps = {
  /** The visible label, already translated; it's also the accessible name. */
  label: string;
  onPress: () => void;
  /** `prominent`, filled with the accent, by default; `bordered` for inline errors. */
  variant?: 'prominent' | 'bordered';
};
