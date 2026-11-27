// The app's one source for the reduced-motion setting, as docs/design/motion.md, section 5,
// describes. It starts from the value Reanimated reads at launch, stays current through a single
// AccessibilityInfo listener, and mirrors the value into a shared value for worklets.
import { useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';
import { makeMutable, useReducedMotion } from 'react-native-reanimated';

// Reanimated's useReducedMotion returns a constant it reads once at launch; it holds no React
// state, so calling it here is safe.
// eslint-disable-next-line react-hooks/rules-of-hooks
let current: boolean = useReducedMotion();
const listeners = new Set<() => void>();

/** The reduced-motion setting for worklets. Read it with `.get()` on the UI thread. */
export const reducedMotion = makeMutable(current);

function update(enabled: boolean) {
  if (enabled === current) return;
  current = enabled;
  reducedMotion.set(enabled);
  for (const listener of listeners) listener();
}

AccessibilityInfo.addEventListener('reduceMotionChanged', update);
// Catches a change made between launch and this module loading.
void AccessibilityInfo.isReduceMotionEnabled().then(update);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return current;
}

/** Whether to use the reduced-motion fallbacks. Re-renders when the setting changes. */
export function useMotionPreference(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot);
}
