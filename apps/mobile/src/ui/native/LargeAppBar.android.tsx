// Android: Material 3 Expressive's large flexible top app bar, from the local module in
// modules/large-app-bar, because neither React Native Screens nor Expo UI 58 has it. The bar
// follows the list's native scroll view on the UI thread, and settles on Material's snap spring.
// Colors and both title styles are explicit, so dynamic color and Compose's weight 400 never
// replace the brand.
//
// - The bar takes no touches. A touch band under its collapsed height, the only part rows scroll
//   beneath, stops React Native's and Gesture Handler's hit tests, so a tap or a swipe on the bar
//   never reaches a row, while a drag that starts there still scrolls the list.
// - Both sit below a view with no height: the stack's header view around them takes every native
//   touch in its frame, so it must cover nothing.
import { Host } from '@expo/ui';
import { requireNativeView } from 'expo';
import { View, type ColorValue, type NativeSyntheticEvent, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useLayoutDirection } from '../direction';
import type { TypeStyle } from '../theme';
import type { AppBarHeights, LargeAppBarProps } from './LargeAppBar.types';

type TitleStyle = { fontSize: number; lineHeight: number; fontWeight: number };

type LargeAppBarViewProps = {
  title: string;
  scrollViewTag?: number;
  statusBarInset: number;
  containerColor: ColorValue;
  scrolledContainerColor: ColorValue;
  titleColor: ColorValue;
  largeTitle: TitleStyle;
  smallTitle: TitleStyle;
  onHeightsChange: (event: NativeSyntheticEvent<AppBarHeights>) => void;
};

const LargeAppBarView = requireNativeView<LargeAppBarViewProps>('LargeAppBar', 'LargeAppBarView');
const TouchBandView = requireNativeView<ViewProps>('LargeAppBar', 'TouchBandView');

function titleStyle(type: TypeStyle): TitleStyle {
  return {
    fontSize: type.fontSize ?? 0,
    lineHeight: type.lineHeight ?? 0,
    fontWeight: Number(type.fontWeight ?? 400),
  };
}

export function LargeAppBar({ title, scrollViewTag, heights, onHeightsChange }: LargeAppBarProps) {
  const { theme, rt } = useUnistyles();
  const direction = useLayoutDirection();
  const statusBarInset = useSafeAreaInsets().top;
  return (
    <View style={styles.anchor}>
      <TouchBandView style={styles.band(heights.collapsed)} />
      <View style={styles.bar(heights.expanded)}>
        <Host
          style={styles.fill}
          colorScheme={rt.themeName}
          layoutDirection={direction === 'rtl' ? 'rightToLeft' : 'leftToRight'}
        >
          <LargeAppBarView
            title={title}
            scrollViewTag={scrollViewTag}
            statusBarInset={statusBarInset}
            containerColor={theme.colors.bg}
            scrolledContainerColor={theme.colors.appBarScrolled}
            titleColor={theme.colors.textPrimary}
            largeTitle={titleStyle(theme.typography.largeTitle)}
            smallTitle={titleStyle(theme.typography.navTitle)}
            onHeightsChange={({ nativeEvent: { expanded, collapsed } }) =>
              onHeightsChange({ expanded, collapsed })
            }
          />
        </Host>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: { height: 0 },
  band: (height: number) => ({ position: 'absolute', top: 0, start: 0, end: 0, height }),
  bar: (height: number) => ({
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    height,
    pointerEvents: 'none',
  }),
  fill: { flex: 1 },
});
