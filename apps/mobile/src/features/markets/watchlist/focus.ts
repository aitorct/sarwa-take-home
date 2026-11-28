// Where a screen reader's focus goes after it removes a Watchlist row, as plan 008, Decision 8,
// describes: once the row has gone, and on iOS once the confirmation has been spoken, to the row
// that took its place, to the row above when the last row went, or to the empty state's title.
// Rows register their accessible element by id.
import { createContext, use } from 'react';
import type { HostInstance } from 'react-native';

export type RowFocus = {
  /** Records a row's accessible element, or forgets it with null. */
  register: (id: string, node: HostInstance | null) => void;
};

export const RowFocusContext = createContext<RowFocus | null>(null);

export function useRowFocus(): RowFocus | null {
  return use(RowFocusContext);
}

/** The row that takes focus after `removed` leaves: the next one, else the one above, else none. */
export function focusTarget(
  shown: readonly string[],
  removed: string,
  index: number,
): string | undefined {
  const rest = shown.filter((id) => id !== removed);
  return rest[index] ?? rest[index - 1];
}
