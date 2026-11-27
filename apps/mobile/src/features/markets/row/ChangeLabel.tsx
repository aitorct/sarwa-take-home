// The row's 24-hour change: "▲ +1.25%" in up, "▼ -0.41%" in down and "0.00%" in neutral with no
// arrow, its tone from the displayed value. While prices are stale it takes the stale tone and
// keeps its sign and arrow, so the direction still reads. Screen readers get the change in words
// from RowA11y, so the arrows are never read.
import { Text } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useStale } from '@/core/status';
import type { Tone } from '@/lib/format';

import { useDayPercent } from './dayChange';
import { ROW_TEXT_SCALE_CAP } from './layout';

/** The change's arrows, which don't mirror in right-to-left layouts. */
export const ARROWS: Record<Tone, string> = { up: '▲ ', down: '▼ ', neutral: '' };

export function ChangeLabel({ id }: { id: string }) {
  const percent = useDayPercent(id);
  const stale = useStale();
  if (!percent) return null;
  return (
    <Text
      style={styles.change(stale ? 'stale' : percent.tone)}
      numberOfLines={1}
      maxFontSizeMultiplier={ROW_TEXT_SCALE_CAP}
    >
      {ARROWS[percent.tone]}
      {percent.text}
    </Text>
  );
}

const styles = StyleSheet.create((theme) => ({
  change: (tone: Tone | 'stale') => ({ ...theme.typography.changeRow, color: theme.colors[tone] }),
}));
