// The detail screen's bar title, as plan 009, Decision 6, describes: the 24-point logo, 8 points,
// then the symbol, so the company the user tapped keeps its mark on the push. Screen readers get
// one header element, labeled with the symbol, and the logo stays hidden. On iOS that element is
// the navigation bar's own title control, which reads `navigationItem.title`; this view hides from
// VoiceOver, since the control also became an element of its own at larger text sizes and the
// title read twice. On Android this view is the header.
//
// - iOS: Expo Router's `headerTitle` makes it the navigation item's title view, centered between
//   the glass buttons, while `navigationItem.title` keeps the symbol for the back button's menu and
//   the Large Content Viewer. The symbol follows the system title's own growth with Dynamic Type,
//   measured in task 8: Headline, 17 points at the default size, growing to 21 at XXL and holding
//   there, never below 17. The logo grows with it.
// - Android: at the start after the back arrow, in Title Large at weight 500; the symbol follows
//   font scaling as the native title does, and the logo grows with it to the row's 1.3× cap.
// - Plan 007's check 7, run again in task 8, found the pair in place on the push's first frame on
//   both platforms, moving only with the platform's own push transition.
import { Platform, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { AssetLogo } from '@/ui/logo';
import { ROW_TEXT_SCALE_CAP } from '@/ui/theme';

/** The logo's size in the bar, before the text scale. */
export const TITLE_LOGO_SIZE = 24;

/** iOS's navigation bar title stops growing at XXL, where Headline is 21 points. */
export const IOS_TITLE_SCALE_CAP = 21 / 17;

/**
 * The title's text scale: on iOS the system title's own, which never shrinks below the default and
 * stops at XXL; on Android the row's, which the logo shares so it reuses the row's decoded image.
 */
export function titleScale(fontScale: number, platform: typeof Platform.OS = Platform.OS): number {
  const cap = platform === 'ios' ? IOS_TITLE_SCALE_CAP : ROW_TEXT_SCALE_CAP;
  return Math.min(Math.max(fontScale, 1), cap);
}

export function DetailTitle({
  id,
  symbol,
  logoUrl,
}: {
  id: string;
  symbol: string;
  logoUrl: string | undefined;
}) {
  // A theme change doesn't update a style the bar keeps, so the color is read in render.
  const { theme } = useUnistyles();
  const scale = titleScale(useWindowDimensions().fontScale);
  return (
    <View
      accessible={Platform.OS !== 'ios'}
      accessibilityElementsHidden={Platform.OS === 'ios'}
      accessibilityRole="header"
      accessibilityLabel={symbol}
      style={styles.title}
      testID="detail-title"
    >
      <AssetLogo id={id} symbol={symbol} logoUrl={logoUrl} size={TITLE_LOGO_SIZE} scale={scale} />
      <Text
        style={[styles.symbol(scale), { color: theme.colors.textPrimary }]}
        numberOfLines={1}
        // iOS sizes the symbol itself, as the system title grows; Android follows font scaling.
        allowFontScaling={Platform.OS !== 'ios'}
      >
        {symbol}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[2],
    // Android's bar stretches its title slot across the bar; the header element hugs the pair.
    alignSelf: 'flex-start',
    // Android: the native title's own start, after the back arrow (task 8 measured 60 dp).
    marginStart: Platform.OS === 'android' ? 4 : 0,
  },
  symbol: (scale: number) => ({
    ...theme.typography.navTitle,
    ...(Platform.OS === 'ios'
      ? {
          fontSize: (theme.typography.navTitle.fontSize ?? 17) * scale,
          lineHeight: (theme.typography.navTitle.lineHeight ?? 22) * scale,
        }
      : null),
  }),
}));
