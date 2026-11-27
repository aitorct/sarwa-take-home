// Android: Material Symbols drawn as text from fonts embedded at build time through expo-font's
// config plugin, so a glyph shows on the first frame of a cold start and of a recycled row.
// expo-symbols renders nothing until it loads its font on every mount, and lets the glyph grow past
// its box with the text, so plan 006, Decision 15, draws the fonts directly.
import type { ColorValue } from 'react-native';
import { Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { iconScale, type IconName, type IconProps } from './Icon.types';

const OUTLINED = 'MaterialSymbols_400Regular';
const FILLED = 'MaterialSymbols_400Regular_Filled';

// Codepoints from the Material Symbols font, as expo-symbols' table lists them.
const GLYPHS: Record<IconName, { codepoint: number; filled: boolean }> = {
  watched: { codepoint: 0xe838, filled: true }, // star
  watch: { codepoint: 0xe838, filled: false }, // star, outlined
  unwatch: { codepoint: 0xe838, filled: true }, // star, filled
  stale: { codepoint: 0xe8b5, filled: false }, // schedule
  offline: { codepoint: 0xe648, filled: false }, // wifi_off
  error: { codepoint: 0xe002, filled: false }, // warning
  market: { codepoint: 0xe6e1, filled: false }, // show_chart
};

// Material Symbols draw within the middle 20 of their 24 units, so the font is a little larger
// than the box for the glyph to fill it, as an SF Symbol does.
const GLYPH_TO_BOX = 24 / 20;

export function Icon({ name, size, color, maxScale }: IconProps) {
  const box = size * iconScale(useWindowDimensions().fontScale, maxScale);
  const glyph = GLYPHS[name];
  return (
    <View
      style={styles.box(box)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text allowFontScaling={false} style={styles.glyph(box * GLYPH_TO_BOX, glyph.filled, color)}>
        {String.fromCharCode(glyph.codepoint)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: (box: number) => ({
    width: box,
    height: box,
    alignItems: 'center',
    justifyContent: 'center',
  }),
  glyph: (fontSize: number, filled: boolean, color: ColorValue) => ({
    fontFamily: filled ? FILLED : OUTLINED,
    fontSize,
    lineHeight: fontSize,
    color,
    includeFontPadding: false,
  }),
});
