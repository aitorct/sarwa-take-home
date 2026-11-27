// The stock's monogram: its symbol's first letter on one of eight circles, picked from a hash of
// its id so a stock keeps its color everywhere. docs/design/tokens.md lists the circles.
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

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

export const MONOGRAM_SIZE = 36;

export function Monogram({ id, symbol }: { id: string; symbol: string }) {
  return (
    <View style={styles.circle(monogramIndex(id))}>
      <Text style={styles.letter} allowFontScaling={false}>
        {symbol.charAt(0)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  circle: (index: number) => ({
    width: MONOGRAM_SIZE,
    height: MONOGRAM_SIZE,
    borderRadius: MONOGRAM_SIZE / 2,
    backgroundColor: theme.colors[CIRCLES[index] ?? 'monogram1'],
    alignItems: 'center',
    justifyContent: 'center',
  }),
  letter: { ...theme.typography.rowSymbol, color: theme.colors.monogramInk },
}));
