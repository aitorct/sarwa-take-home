// The props both platform buttons take: a filled, prominent button in the brand's accent, for the
// one action a state view offers, such as "Try again".

export type ButtonProps = {
  /** The visible label, already translated; it's also the accessible name. */
  label: string;
  onPress: () => void;
};
