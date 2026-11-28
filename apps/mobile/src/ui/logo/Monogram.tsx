// A stock's monogram: its symbol's first letter on one of four circles, picked from a hash of its
// id so a stock keeps its color everywhere. docs/design/tokens.md lists the circles. It fills a
// logo's circle while the logo loads, after it fails, and where a company has none. The circle and
// its letter grow with the text, up to the row's cap, and the letter keeps the same share of the
// circle at every size: 15 points in a row's 36-point circle, 10 in a 24-point one.
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { MONOGRAM_SIZE, ROW_TEXT_SCALE_CAP } from '../theme';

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
  /** The row's text scale, capped at `ROW_TEXT_SCALE_CAP`. */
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
        style={styles.letter(size * LETTER_RATIO)}
        maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}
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
