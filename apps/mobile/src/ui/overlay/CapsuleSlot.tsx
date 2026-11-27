// The app-level slot for the status capsule: one layer over every screen, so the capsule floats
// above the native tab bar, stays put while screens push and pop, and never re-enters on
// navigation. Plans 005 and 006 render the capsule in it. docs/design/ux-foundations.md, section
// 5.3, and plan 002, Decision 2, describe the capsule.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useTabBarClearance, useWindowEdge } from './tabBarClearance';

export function CapsuleSlot({ children }: { children?: ReactNode }) {
  const clearance = useTabBarClearance();
  const { ref, onLayout } = useWindowEdge();
  return (
    <View ref={ref} onLayout={onLayout} collapsable={false} style={styles.layer}>
      <View style={styles.slot(clearance)}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  layer: {
    ...StyleSheet.absoluteFillObject,
    // Above the native tab bar and every screen, while touches pass through to them.
    zIndex: 1000,
    pointerEvents: 'box-none',
  },
  slot: (clearance: number) => ({
    position: 'absolute',
    start: theme.space[4],
    end: theme.space[4],
    // 8 points or dp above the tab bar.
    bottom: clearance + theme.space[2],
    alignItems: 'center',
    pointerEvents: 'box-none',
  }),
}));
