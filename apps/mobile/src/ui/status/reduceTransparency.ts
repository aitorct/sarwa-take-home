// Whether iOS's Reduce Transparency setting is on, so glass shows its solid fallback.
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useReduceTransparency(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let current = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((enabled) => {
        if (current) setReduced(enabled);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      'reduceTransparencyChanged',
      setReduced,
    );
    return () => {
      current = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}
