// What the status capsule shows, already translated, and how it reports its height. The root layout
// maps the capsule's state to this; the component only draws it and moves, as plan 006, Decision
// 12, splits them.

/** The mark before the text: a pulsing or static gray dot, the Wi-Fi-slash glyph or the live dot. */
export type CapsuleMark = 'pulse' | 'dot' | 'offline' | 'live';

export type CapsuleContent = {
  /** Tells messages apart, so a change swaps the content. */
  key: string;
  mark: CapsuleMark;
  /** The visible text. */
  text: string;
  /** What screen readers read on focus: the text, or a longer form of it. */
  spokenText: string;
};

export type StatusCapsuleProps = {
  /** The message to show, or nothing to leave. */
  content: CapsuleContent | undefined;
  /** The capsule's height plus its gap above the tab bar as it enters, and 0 once it has left. */
  onInsetChange: (height: number) => void;
};

/** The space between the capsule and the content above it, added to its height for lists. */
export const CAPSULE_GAP = 8;
/** How far the capsule rises as it enters and drops as it leaves. */
export const CAPSULE_TRAVEL = 16;
