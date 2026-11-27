// The small filled star after a watched stock's symbol; an unwatched stock shows nothing, so rows
// carry no button for an occasional action, as plan 002, Decision 10, decides.
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Icon } from '@/ui/icons';

import { useIsWatched } from './store';

const STAR_SIZE = 14;
// A five-pointed star carries its weight below its box's center, so centering the boxes makes it
// look low beside the symbol. Raising it by half a point centers its body on the capitals.
const OPTICAL_LIFT = 0.5;

export function WatchedStar({ id, maxScale }: { id: string; maxScale?: number }) {
  const watched = useIsWatched(id);
  const { theme } = useUnistyles();
  if (!watched) return null;
  return (
    <View style={styles.lift}>
      <Icon name="watched" size={STAR_SIZE} color={theme.colors.accent} maxScale={maxScale} />
    </View>
  );
}

const styles = StyleSheet.create({
  lift: { transform: [{ translateY: -OPTICAL_LIFT }] },
});
