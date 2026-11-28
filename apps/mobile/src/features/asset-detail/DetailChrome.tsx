// The detail screen's native header: the symbol as the title and the star as its trailing item.
// Both show once the stock is known, from the list cache or the detail, so a cold link shows an
// empty title and no star rather than a placeholder or a star that could watch an unknown id
// (plan 007, Decision 10). This renders only when the symbol or the name changes, since a page's
// Stack.Screen sets the options again whenever their identity changes.
import { Stack } from 'expo-router';

import { HeaderStar } from '@/features/watchlist';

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
      {name !== undefined ? (
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.View>
            <HeaderStar id={id} name={name} />
          </Stack.Toolbar.View>
        </Stack.Toolbar>
      ) : null}
    </>
  );
}
