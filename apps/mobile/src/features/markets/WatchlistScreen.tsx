// The Watchlist: the starred stocks, newest first, in the same live rows as Stocks, as
// docs/design/ux-foundations.md, section 4, describes. Removing a stock here slides its row out and
// closes the gap, as plan 008, Decisions 2 and 3, describe: the store drops the stock at once, so
// every other screen updates, while this screen keeps the row, frozen, until it has gone.
//
// - A swipe records the leaving row in the callback that removes the stock from the store, so
//   every commit holds the row until its slot has closed.
// - The menu's removal waits for the menu to close, then slides the row out from rest; a screen
//   reader's removal slides it out at once.
// - Only the focused screen animates. Removals made elsewhere apply at once, and the leaving set
//   clears when the screen blurs, or for an entry that never reports gone.
import { useIsFocused } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Text } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useAssetList, type ListedAsset } from '@/core/api';
import { useWatchedIds, watchlistStore } from '@/features/watchlist';
import { duration } from '@/ui/motion';

import { RowMenuProvider } from './menu/RowMenuProvider';
import { sameIds, withLeaving } from './watchlist/leaving';
import { RemovalContext, type Removal, type RemovalVia } from './watchlist/removal';
import { useLeaving, type Leaving } from './watchlist/useLeaving';
import { WatchlistList } from './watchlist/WatchlistList';

/**
 * How long each platform's menu takes to close after its action, before the row slides out, so
 * the row never moves under the closing menu (plan 008, Decision 6). Measured on device from the
 * action to the menu's last frame, plus a frame: about 116 ms for Compose's menu on Android, and
 * about 150 to 200 ms for iOS's context menu with its preview.
 */
export const MENU_CLOSE_MS = Platform.OS === 'ios' ? 250 : 130;

/** The longest a removal takes: the menu's wait, the slide's fade and the slot closing. */
const REMOVAL_MS = MENU_CLOSE_MS + duration.fast + duration.standard;
/** An entry that hasn't reported gone by then is dropped, so no row stays on screen for good. */
export const LEAVING_TIMEOUT_MS = 2 * REMOVAL_MS;

/** The ids to show, kept across renders so a leaving row stays where it was. */
function useShownIds(ids: readonly string[], leaving: Leaving) {
  const [shown, setShown] = useState<readonly string[]>(ids);
  const next = withLeaving(shown, ids, new Set(leaving.keys()));
  if (!sameIds(next, shown)) setShown(next);
  return next;
}

export function WatchlistScreen() {
  const { t } = useTranslation('markets');
  const list = useAssetList();
  const ids = useWatchedIds();
  const isFocused = useIsFocused();
  const { leaving, begin, exitAfter, end } = useLeaving({
    focused: isFocused,
    timeoutMs: LEAVING_TIMEOUT_MS,
  });

  const shownIds = useShownIds(ids, leaving);
  const byId = new Map((list.data ?? []).map((asset) => [asset.id, asset]));
  const assets: ListedAsset[] = shownIds.flatMap((id) => byId.get(id) ?? []);

  // A committed swipe: its row is already sliding out.
  const onLeave = (id: string) => {
    if (isFocused) begin(id, 'sliding');
  };

  const removal: Removal = {
    remove: (id: string, via: RemovalVia) => {
      if (isFocused && via === 'menu') {
        // The row stays at rest while the menu closes, then slides out.
        begin(id, 'waiting');
        exitAfter(id, MENU_CLOSE_MS);
      } else if (isFocused) {
        begin(id, 'exiting');
      }
      watchlistStore.getState().remove(id);
    },
  };

  const caption = <Text style={styles.caption}>{t('caption')}</Text>;
  return (
    <RemovalContext value={removal}>
      <RowMenuProvider onRemove={(id) => removal.remove(id, 'menu')}>
        <WatchlistList
          assets={assets}
          market={list.data ?? []}
          leaving={leaving}
          header={assets.length > 0 ? caption : undefined}
          onLeave={onLeave}
          onClosed={end}
        />
      </RowMenuProvider>
    </RemovalContext>
  );
}

const styles = StyleSheet.create((theme) => ({
  caption: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    paddingHorizontal: theme.space[4],
    paddingBottom: theme.space[3],
  },
}));
