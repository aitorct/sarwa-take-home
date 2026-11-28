// The props both platform menus take: the Android long-press menu, one per screen, anchored to the
// long-pressed row, as plan 008, Decision 5, describes. iOS uses expo-router's Link.Menu on the row
// instead, so its file renders nothing.

export type RowMenuIcon = 'star' | 'starFilled' | 'open';

export type RowMenuItem = {
  key: string;
  /** The visible label, already translated. */
  label: string;
  icon: RowMenuIcon;
  onPress: () => void;
};

/** Where the menu hangs from: a zero-width box at the row's end edge, spanning its height. */
export type RowMenuAnchor = { x: number; y: number; height: number };

export type RowMenuProps = {
  /** The row's box in the overlay's coordinates, or null while the menu is closed. */
  anchor: RowMenuAnchor | null;
  items: readonly RowMenuItem[];
  /** Called when the menu asks to close: an outside tap, back, or after an item's press. */
  onDismiss: () => void;
};
