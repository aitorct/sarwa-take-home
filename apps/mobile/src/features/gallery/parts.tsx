// The gallery's own building blocks: a titled section per component, and buttons that set states.
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

/** A row of state buttons that wraps. */
export function Controls({ children }: { children: ReactNode }) {
  return <View style={styles.controls}>{children}</View>;
}

export function StateButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.button}>
      <Text style={styles.buttonLabel}>{label}</Text>
    </Pressable>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <Text style={styles.note}>{children}</Text>;
}

/**
 * One line of live values, such as the Live data section's. It stays on one line and shrinks its
 * text to fit rather than wrapping, so a value that grows never moves the content below.
 */
export function Readout({ children }: { children: ReactNode }) {
  return (
    <Text style={styles.note} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create((theme) => ({
  section: { gap: theme.space[3] },
  title: { ...theme.typography.sectionTitle, color: theme.colors.textPrimary },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] },
  button: {
    minHeight: theme.size.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: theme.space[3],
    borderRadius: theme.radius.capsule,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.separator,
  },
  buttonLabel: { ...theme.typography.button, color: theme.colors.accent },
  note: { ...theme.typography.caption, color: theme.colors.textSecondary },
}));
