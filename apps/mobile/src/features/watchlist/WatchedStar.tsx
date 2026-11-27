// The small filled star after a watched stock's symbol; an unwatched stock shows nothing, so rows
// carry no button for an occasional action, as plan 002, Decision 10, decides.
import { useUnistyles } from 'react-native-unistyles';

import { Icon } from '@/ui/icons';

import { useIsWatched } from './store';

const STAR_SIZE = 14;

export function WatchedStar({ id }: { id: string }) {
  const watched = useIsWatched(id);
  const { theme } = useUnistyles();
  if (!watched) return null;
  return <Icon name="watched" size={STAR_SIZE} color={theme.colors.accent} />;
}
