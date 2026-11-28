// A stock's monogram: its symbol's first letter on one of four circles, picked from a hash of its
// id so a stock keeps its color everywhere. docs/design/tokens.md lists the circles. It's the
// fallback: it fills a logo's circle after the logo fails and where a company has none, while a
// logo still loading shows its empty circle. The circle and its letter grow by the caller's scale,
// and the letter keeps the same share of the circle at every size: 15 points in a row's 36-point
// circle, 10 in a 24-point one. The letter ignores the system's text size itself, since the scale
// already carries it, capped where each caller caps it.
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { MONOGRAM_SIZE } from '../theme';

const CIRCLES = ['monogram1', 'monogram2', 'monogram3', 'monogram4'] as const;

/** The letter's size as a share of the circle's: `row-symbol`'s 15 points in a 36-point circle. */
const LETTER_RATIO = 15 / 36;
/** The letter's line height as a share of its size: `row-symbol`'s 20 over 15. */
const LINE_RATIO = 20 / 15;

/** A stable index into the four circles for an id. */
export function monogramIndex(id: string): number {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  }
  return hash % CIRCLES.length;
}

export function Monogram({
  id,
  symbol,
  scale,
  size = MONOGRAM_SIZE,
}: {
  id: string;
  symbol: string;
  /** The text scale, as the caller caps it: the row's 1.3, or the iOS bar title's 21/17. */
  scale: number;
  /** The circle's size before the text scale, in points. */
  size?: number;
}) {
  return (
    <View
      style={styles.circle(monogramIndex(id), size * scale)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* The letter is decoration: the symbol beside it already reads. */}
      <Text
        style={styles.letter(size * scale * LETTER_RATIO)}
        allowFontScaling={false}
        accessible={false}
        importantForAccessibility="no"
      >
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
  letter: (fontSize: number) => ({
    fontSize,
    lineHeight: fontSize * LINE_RATIO,
    fontWeight: theme.typography.rowSymbol.fontWeight,
    color: theme.colors.monogramInk,
  }),
}));
