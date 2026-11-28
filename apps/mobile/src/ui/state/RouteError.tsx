// The view a screen shows when it fails while rendering, as docs/design/ux-foundations.md, section
// 5.5, describes: "Something went wrong" with Try again, which renders the route again. It takes
// the route's place only, so the header, back and the tabs keep working. Every screen route
// exports it as its `ErrorBoundary`, with its text and an `onError` that reaches the logger, which
// `ui` can't import (plan 006, Decision 18).
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useAppBarHeights } from '@/ui/navigation';
import { useScreenBottomInset } from '@/ui/overlay';

import { StateView } from './StateView';

export type RouteErrorProps = {
  /** The error the route threw, from Expo Router's error boundary. */
  error: Error;
  /** Renders the route again, from Expo Router's error boundary. */
  retry: () => Promise<void>;
  /** "Something went wrong", translated. */
  title: string;
  /** "Try again", translated. */
  actionLabel: string;
  /** Called once for each error, to log it. */
  onError: (error: Error) => void;
};

export function RouteError({ error, retry, title, actionLabel, onError }: RouteErrorProps) {
  const headerHeight = useHeaderHeight();
  // Android's root screens draw the app bar over the screen, outside this view's route.
  const appBar = useAppBarHeights();
  const tabBar = useScreenBottomInset();

  // Once per error: a re-render, or an effect run twice in development, doesn't report it again.
  const reported = useRef<Error | null>(null);
  useEffect(() => {
    if (reported.current === error) return;
    reported.current = error;
    onError(error);
  }, [error, onError]);

  return (
    <View
      style={styles.frame(appBar?.expanded ?? (Platform.OS === 'ios' ? headerHeight : 0), tabBar)}
    >
      <StateView
        icon="error"
        title={title}
        action={{ label: actionLabel, onPress: () => void retry() }}
      />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // On iOS the header and the tab bar float over the screen, so the view centers between them. On
  // Android the screen ends above the navigation bar, and starts under the large app bar on the
  // root screens or below the small one elsewhere.
  frame: (top: number, tabBar: number) => ({
    flex: 1,
    backgroundColor: theme.colors.bg,
    paddingTop: top,
    paddingBottom: Platform.OS === 'ios' ? tabBar : 0,
  }),
}));
