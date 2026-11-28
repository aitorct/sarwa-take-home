// Android: Material Symbols drawn as text from fonts embedded at build time through expo-font's
// config plugin, so a glyph shows on the first frame of a cold start and of a recycled row.
// expo-symbols renders nothing until it loads its font on every mount, and lets the glyph grow past
// its box with the text, so plan 006, Decision 15, draws the fonts directly.
import type { ColorValue } from 'react-native';
import { Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { ICON_BOX_SCALE, iconScale, type IconName, type IconProps } from './Icon.types';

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
  starOff: { codepoint: 0xe838, filled: false }, // star, outlined
  starOn: { codepoint: 0xe838, filled: true }, // star, filled
  rangeError: { codepoint: 0xe000, filled: false }, // error
  watchlistEmpty: { codepoint: 0xe838, filled: false }, // star, outlined
};

// Material Symbols draw inside their em square with some margin, so the icon's box is the glyph's
// whole em square, a little larger than `size`, for the visible glyph to match an SF Symbol of
// that size: measured on device, a filled star then stands as tall beside the text as SF's
// star.fill does. The text fills the box exactly, so no part of the glyph is clipped.
const EM_PER_SIZE = ICON_BOX_SCALE;

export function Icon({ name, size, color, maxScale, testID }: IconProps) {
  const em = size * EM_PER_SIZE * iconScale(useWindowDimensions().fontScale, maxScale);
  const glyph = GLYPHS[name];
  return (
    <View
      style={styles.box(em)}
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text allowFontScaling={false} style={styles.glyph(em, glyph.filled, color)}>
        {String.fromCharCode(glyph.codepoint)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: (em: number) => ({ width: em, height: em }),
  glyph: (em: number, filled: boolean, color: ColorValue) => ({
    fontFamily: filled ? FILLED : OUTLINED,
    fontSize: em,
    lineHeight: em,
    width: em,
    height: em,
    textAlign: 'center',
    textAlignVertical: 'center',
    color,
    includeFontPadding: false,
  }),
});
