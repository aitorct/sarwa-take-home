// Styles for a scroll view under an iOS large title, in a right-to-left layout. iOS 26 places the
// large title inside the screen's scroll view, and React Native mirrors a right-to-left scroll view
// with a negative horizontal scale that its content undoes, which the title doesn't: its glyphs
// draw mirrored at the left. So that scroll view stays left to right and lays its content out
// right to left instead. Elsewhere both styles are empty. The direction is fixed for the run.
import { I18nManager, Platform } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

const underMirroredTitle = Platform.OS === 'ios' && I18nManager.isRTL;

export const largeTitleScroll = StyleSheet.create({
  /** For the scroll view itself. */
  scroll: underMirroredTitle ? { direction: 'ltr' } : {},
  /** For its content container. */
  content: underMirroredTitle ? { direction: 'rtl' } : {},
});
