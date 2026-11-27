// The stock's monogram: its symbol's first letter on one of eight circles, picked from a hash of
// its id so a stock keeps its color everywhere. docs/design/tokens.md lists the circles. It grows
// with the row's text, up to the row's cap.
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { MONOGRAM_SIZE, ROW_TEXT_SCALE_CAP } from './layout';

const CIRCLES = [
  'monogram1',
  'monogram2',
  'monogram3',
  'monogram4',
  'monogram5',
  'monogram6',
  'monogram7',
  'monogram8',
] as const;

/** A stable index into the eight circles for an id. */
export function monogramIndex(id: string): number {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  }
  return hash % CIRCLES.length;
}

export function Monogram({ id, symbol, scale }: { id: string; symbol: string; scale: number }) {
  return (
    <View style={styles.circle(monogramIndex(id), MONOGRAM_SIZE * scale)}>
      <Text style={styles.letter} maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}>
        {symbol.charAt(0)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  circle: (index: number, size: number) => ({
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: theme.colors[CIRCLES[index] ?? 'monogram1'],
    alignItems: 'center',
    justifyContent: 'center',
  }),
  letter: { ...theme.typography.rowSymbol, color: theme.colors.monogramInk },
}));
