// Configures Unistyles with the app's themes. The entry file imports it before Expo Router, so
// it runs before any StyleSheet.create. The app follows the system appearance.
import { StyleSheet } from 'react-native-unistyles';

import { darkTheme, lightTheme } from './themes';

type AppThemes = {
  light: typeof lightTheme;
  dark: typeof darkTheme;
};

declare module 'react-native-unistyles' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Unistyles' documented augmentation
  export interface UnistylesThemes extends AppThemes {}
}

StyleSheet.configure({
  themes: { light: lightTheme, dark: darkTheme },
  settings: { adaptiveThemes: true },
});
