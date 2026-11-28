// The native chrome's colors and header options, from the theme tokens. Native navigation takes
// colors as props, so these read the theme through useUnistyles(). Colors are set explicitly on
// Android, where dynamic color would otherwise replace the brand.
import { createElement } from 'react';
import {
  DarkTheme,
  DefaultTheme,
  type NativeStackNavigationOptions,
  type Theme,
} from 'expo-router';
import { DynamicColorIOS, Platform } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { darkTheme, lightTheme } from '../theme';
import { AppBarHeader } from './appBar';

/** The navigation theme for the stacks, so screens and pushes use the app's background. */
export function useNavigationTheme(): Theme {
  const { theme, rt } = useUnistyles();
  const base = rt.themeName === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.colors.accent,
      background: theme.colors.bg,
      card: theme.colors.bg,
      text: theme.colors.textPrimary,
      border: theme.colors.separator,
      notification: theme.colors.accent,
    },
  };
}

/** Header options shared by both tab stacks. */
export function useStackScreenOptions(): NativeStackNavigationOptions {
  const { theme } = useUnistyles();
  if (Platform.OS === 'ios') {
    return {
      // The system draws the bar over the content, with the scroll-edge effect.
      headerTransparent: true,
      headerShadowVisible: false,
      headerLargeTitleShadowVisible: false,
      headerBackButtonDisplayMode: 'minimal',
      headerTintColor: theme.colors.textPrimary,
      contentStyle: { backgroundColor: theme.colors.bg },
    };
  }
  return {
    headerShadowVisible: false,
    headerStyle: { backgroundColor: theme.colors.bg },
    headerTintColor: theme.colors.textPrimary,
    // Title Large at 500, the emphasized style, as on the root screens' bar.
    headerTitleStyle: {
      fontSize: theme.typography.navTitle.fontSize,
      fontWeight: theme.typography.navTitle.fontWeight,
    },
    contentStyle: { backgroundColor: theme.colors.bg },
  };
}

/**
 * Options for a tab's root screen, Stocks or the Watchlist. iOS shows the system's large title.
 * Android replaces the native header with the large flexible app bar, drawn over the screen's list,
 * which the list registers with `useListAppBar`.
 */
export function rootScreenOptions(title: string): NativeStackNavigationOptions {
  if (Platform.OS === 'ios') return { title, headerLargeTitleEnabled: true };
  return {
    title,
    headerTransparent: true,
    header: ({ route }) => createElement(AppBarHeader, { routeKey: route.key, title }),
  };
}

/**
 * The native tab bar's colors. On iOS, dynamic colors adapt to the glass and the appearance
 * without a re-render; the system draws the bar itself. On Android, every state is explicit.
 */
export function useTabBarColors() {
  const { theme } = useUnistyles();
  if (Platform.OS === 'ios') {
    return {
      tintColor: DynamicColorIOS({
        light: lightTheme.colors.accent,
        dark: darkTheme.colors.accent,
      }),
    };
  }
  return {
    backgroundColor: theme.colors.surface,
    indicatorColor: theme.colors.navIndicator,
    rippleColor: theme.colors.navIndicator,
    iconColor: { default: theme.colors.textSecondary, selected: theme.colors.accent },
    labelStyle: {
      default: { color: theme.colors.textSecondary },
      selected: { color: theme.colors.textPrimary },
    },
  };
}
