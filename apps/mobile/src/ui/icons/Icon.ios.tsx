// iOS: SF Symbols through expo-symbols, drawn natively.
import { SymbolView, type SFSymbol } from 'expo-symbols';
import { useWindowDimensions } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { iconScale, type IconName, type IconProps } from './Icon.types';

const SYMBOLS: Record<IconName, SFSymbol> = {
  watched: 'star.fill',
  watch: 'star.fill',
  unwatch: 'star.slash',
  stale: 'clock',
  offline: 'wifi.slash',
  error: 'exclamationmark.triangle',
  market: 'chart.line.uptrend.xyaxis',
  starOff: 'star',
  starOn: 'star.fill',
  rangeError: 'exclamationmark.circle',
  watchlistEmpty: 'star',
};

export function Icon({ name, size, color, maxScale, testID }: IconProps) {
  const box = size * iconScale(useWindowDimensions().fontScale, maxScale);
  return (
    <SymbolView
      name={SYMBOLS[name]}
      size={box}
      tintColor={color}
      style={styles.box(box)}
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

const styles = StyleSheet.create({
  box: (box: number) => ({ width: box, height: box }),
});
