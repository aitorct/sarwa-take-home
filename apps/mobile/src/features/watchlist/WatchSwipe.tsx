// The swipe to watch, as plan 006, Decision 6, gives it: SwipeRow with the watchlist's actions.
// In Stocks it reveals "Watch" or "Unwatch" and springs home; in the Watchlist, the `remove`
// variant reveals "Remove" and slides out, and the list removes the row once it has left. The
// store updates at release, and the swiped row's star pops; screen readers reach the same toggle
// as an action on the row's own element.
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { SwipeRow, type SwipeAction } from '@/ui/gestures';

import { useIsWatched, watchlistStore } from './store';
import { markSwiped, SwipeMarkScope } from './swipeMarks';

export function WatchSwipe({
  id,
  variant = 'return',
  onLeave,
  onExited,
  exit,
  testID,
  children,
}: {
  id: string;
  variant?: 'return' | 'remove';
  /** Called at a committed release, just before the store drops a removed stock. */
  onLeave?: () => void;
  /** The `remove` variant's end, once the row has slid out. */
  onExited?: () => void;
  /** Slides the row out with no swipe, as a removal from the menu or a screen reader does. */
  exit?: boolean;
  /** For tests: names the swipe's gesture. */
  testID?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation('watchlist');
  const watched = useIsWatched(id);
  // This row's own scope, so only its star pops.
  const [scope] = useState(() => ({}));
  const removes = variant === 'remove' || watched;

  const action: SwipeAction = removes
    ? {
        key: variant === 'remove' ? 'remove' : 'unwatch',
        label: t(variant === 'remove' ? 'swipe.remove' : 'swipe.unwatch'),
        icon: 'unwatch',
        feedback: 'toggleOff',
      }
    : { key: 'watch', label: t('swipe.watch'), icon: 'watch', feedback: 'toggleOn' };

  // The haptic played on the UI thread; the store never plays one.
  const onCommit = () => {
    // The Watchlist's own row is frozen as it leaves, so a removal marks nothing: the Stocks row
    // for the stock, mounted in the other tab, switches at once.
    if (variant !== 'remove') markSwiped(id, scope);
    const { add, remove } = watchlistStore.getState();
    if (removes) onLeave?.();
    if (removes) remove(id);
    else add(id);
  };

  return (
    <SwipeRow
      resetKey={id}
      action={action}
      onCommit={onCommit}
      variant={variant}
      onExited={onExited}
      exit={exit}
      testID={testID}
    >
      <SwipeMarkScope value={scope}>{children}</SwipeMarkScope>
    </SwipeRow>
  );
}
