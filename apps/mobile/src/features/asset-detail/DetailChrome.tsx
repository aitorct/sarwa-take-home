// The detail screen's native header: the logo and the symbol as the title (plan 009, Decision 6)
// and the star as its trailing item. Both show once the stock is known, from the list cache or the
// detail, so a cold link shows an empty title and no star rather than a placeholder or a star that
// could watch an unknown id (plan 007, Decision 10). This renders only when the symbol, the name or
// the logo changes, and the iOS star when its state does, since a page's Stack.Screen sets the
// options again whenever their identity changes.
//
// On iOS the star is a standard bar button item with the SF Symbols `star` and `star.fill`, so the
// system draws it in the same glass circle as the back button and gives it the native press
// response, as Apple's guidelines for toolbars expect. On Android it's the app's own animated star,
// hosted in the top app bar.
import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { HeaderStar, useHeaderStar } from '@/features/watchlist';

import { DetailTitle } from './DetailTitle';

/**
 * The bar's title options. `DetailTitle` draws the title once the symbol is known. iOS keeps the
 * symbol as the navigation item's title, for the back button's menu and the Large Content Viewer.
 * Android keeps its native title empty: react-native-screens drops the bar's start inset once a
 * title has been empty and never restores it, so an always-empty title puts the custom title in
 * the same place on every push.
 */
export function titleOptions(
  { id, symbol, logoUrl }: { id: string; symbol: string | undefined; logoUrl: string | undefined },
  platform: typeof Platform.OS = Platform.OS,
) {
  return {
    title: platform === 'ios' ? (symbol ?? '') : '',
    headerTitle:
      symbol === undefined
        ? undefined
        : () => <DetailTitle id={id} symbol={symbol} logoUrl={logoUrl} />,
  };
}

export function DetailChrome({
  id,
  symbol,
  name,
  logoUrl,
}: {
  id: string;
  symbol: string | undefined;
  name: string | undefined;
  logoUrl: string | undefined;
}) {
  return (
    <>
      <Stack.Screen options={titleOptions({ id, symbol, logoUrl })} />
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
