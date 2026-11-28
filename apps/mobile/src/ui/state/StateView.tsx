// A full-screen state, such as an error or an empty market, as docs/design/ux-foundations.md,
// section 6, describes: a 48-point symbol in the tertiary tone, a title, a short body when there is
// one, and at most one action, 16, 8 and 24 points apart, at most about 300 points wide, in
// balanced lines. It fades in over `duration.standard`, under reduced motion too, since it's an
// opacity change. Its text arrives translated, as every `ui` component's does.
import { Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion, type EasingFunction } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Icon, type IconName } from '@/ui/icons';
import { duration, easing } from '@/ui/motion';
import { Button } from '@/ui/native';

const ENTER = FadeIn.duration(duration.standard)
  .easing(easing('fade') as EasingFunction)
  .reduceMotion(ReduceMotion.Never);

export type StateViewProps = {
  icon: IconName;
  title: string;
  /** What happened and what to do, when the title alone doesn't say it. */
  body?: string;
  /** The one visible action, such as "Try again". */
  action?: { label: string; onPress: () => void };
  /** An action only for screen readers, such as "Check again" where pulling is the visible way. */
  accessibilityAction?: { label: string; onActivate: () => void };
};

export function StateView({ icon, title, body, action, accessibilityAction }: StateViewProps) {
  const { theme } = useUnistyles();
  return (
    <Animated.View entering={ENTER} style={styles.container}>
      <View
        style={styles.content}
        accessible={accessibilityAction !== undefined}
        accessibilityLabel={
          accessibilityAction ? [title, body].filter(Boolean).join('. ') : undefined
        }
        // A custom action rather than `activate`, which iOS maps to the double tap without its
        // label, so VoiceOver's Actions rotor and TalkBack's actions menu list it by name.
        accessibilityActions={
          accessibilityAction
            ? [{ name: 'screenAction', label: accessibilityAction.label }]
            : undefined
        }
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === 'screenAction') accessibilityAction?.onActivate();
        }}
      >
        <View style={styles.symbol}>
          <Icon name={icon} size={48} color={theme.colors.textTertiary} />
        </View>
        <View style={styles.text}>
          <Text style={styles.title} accessibilityRole="header" textBreakStrategy="balanced">
            {title}
          </Text>
          {body ? (
            <Text style={styles.body} textBreakStrategy="balanced">
              {body}
            </Text>
          ) : null}
        </View>
        {action ? (
          <View style={styles.action}>
            <Button label={action.label} onPress={action.onPress} />
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.space[8],
  },
  content: { maxWidth: 300, alignItems: 'center' },
  symbol: { marginBottom: theme.space[4] },
  text: { alignItems: 'center', gap: theme.space[2] },
  action: { marginTop: theme.space[6] },
  title: { ...theme.typography.emptyTitle, color: theme.colors.textPrimary, textAlign: 'center' },
  body: { ...theme.typography.body, color: theme.colors.textSecondary, textAlign: 'center' },
}));
