// A value that stays at its last defined state when it becomes undefined, for something still
// visible while it fades out after its source has gone, such as the time chip after a scrub's
// release, which would otherwise fade out as an empty bubble.
import { useState } from 'react';

/** `value`, or the last defined value it had while it's undefined. */
export function useHeld<T>(value: T | undefined): T | undefined {
  const [held, setHeld] = useState(value);
  if (value !== undefined && value !== held) setHeld(value);
  return value ?? held;
}
