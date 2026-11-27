// Which sample capsule the checks screen asks the app-level slot to show.
import { useSyncExternalStore } from 'react';

export type CapsuleSample = 'reconnecting' | 'cantReachMarket' | null;

let sample: CapsuleSample = null;
const listeners = new Set<() => void>();

export function showCapsuleSample(next: CapsuleSample): void {
  sample = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCapsuleSample(): CapsuleSample {
  return useSyncExternalStore(subscribe, () => sample);
}
