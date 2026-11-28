// The detail screen's native header: the symbol as the title and the star as its trailing item.
// Both show once the stock is known, from the list cache or the detail, so a cold link shows an
// empty title and no star rather than a placeholder or a star that could watch an unknown id
// (plan 007, Decision 10). This renders only when the symbol or the name changes, and the iOS star
// when its state does, since a page's Stack.Screen sets the options again whenever their identity
// changes.
//
// On iOS the star is a standard bar button item with the SF Symbols `star` and `star.fill`, so the
// system draws it in the same glass circle as the back button and gives it the native press
// response, as Apple's guidelines for toolbars expect. On Android it's the app's own animated star,
// hosted in the top app bar.
import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { HeaderStar, useHeaderStar } from '@/features/watchlist';

export function DetailChrome({
  id,
  symbol,
  name,
}: {
  id: string;
  symbol: string | undefined;
  name: string | undefined;
}) {
  return (
    <>
      <Stack.Screen options={{ title: symbol ?? '' }} />
      {name === undefined ? null : Platform.OS === 'ios' ? (
        <SystemStar id={id} name={name} />
      ) : (
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.View>
            <HeaderStar id={id} name={name} />
          </Stack.Toolbar.View>
        </Stack.Toolbar>
      )}
    </>
  );
}

/** iOS's star: the system's toolbar button, which renders only when the star's state changes. */
function SystemStar({ id, name }: { id: string; name: string }) {
  const { theme } = useUnistyles();
  const star = useHeaderStar(id, name);
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button
        icon={star.watched ? 'star.fill' : 'star'}
        // Off: an outline in the primary text color. On: filled in the accent.
        tintColor={star.watched ? theme.colors.accent : theme.colors.textPrimary}
        accessibilityLabel={star.label}
        onPress={star.toggle}
      />
    </Stack.Toolbar>
  );
}
