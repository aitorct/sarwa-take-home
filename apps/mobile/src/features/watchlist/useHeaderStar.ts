// What the detail header's star needs, for iOS's native toolbar button: whether the stock is
// watched, the label screen readers read, and the press, which toggles the store and plays the
// toggle haptic in the same frame (docs/design/motion.md, section 4.3).
import { useTranslation } from 'react-i18next';

import { feedback } from '@/ui/motion';

import { toggleWatched, useIsWatched } from './store';

export function useHeaderStar(id: string, name: string) {
  const { t } = useTranslation('watchlist');
  const watched = useIsWatched(id);
  return {
    watched,
    label: t(watched ? 'actions.removeNamed' : 'actions.addNamed', { name }),
    toggle: () => {
      toggleWatched(id);
      (watched ? feedback.toggleOff : feedback.toggleOn).play();
    },
  };
}
