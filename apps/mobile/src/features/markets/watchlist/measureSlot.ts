// A slot's laid-out height, measured on the UI thread when it starts closing. Its own module, so
// tests, which run no native layout, can give slots a height.
import { measure, type AnimatedRef } from 'react-native-reanimated';
import type Animated from 'react-native-reanimated';

export function measureSlot(ref: AnimatedRef<Animated.View>): number | null {
  'worklet';
  return measure(ref)?.height ?? null;
}
