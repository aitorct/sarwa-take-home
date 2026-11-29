// A full-screen state, such as an error or an empty market, as docs/design/ux-foundations.md,
// section 6, describes: a 48-point symbol in the tertiary tone, a title, a short body when there is
// one, and at most one action, 16, 8 and 24 points apart, at most about 300 points wide, in
// balanced lines. It fades in over `duration.standard`, under reduced motion too, since it's an
// opacity change, unless it's on screen from the first frame, as an empty Watchlist is at launch.
// Its text arrives translated, as every `ui` component's does.
import type { Ref } from 'react';
import { Text, View, type HostInstance } from 'react-native';
import Animated, { FadeIn, ReduceMotion, type EasingFunction } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Icon, type IconName } from '@/ui/icons';
import { duration, easing } from '@/ui/motion';
import { Button } from '@/ui/native';

// A new builder each time: a builder's methods change it in place.
function enter(delayMs: number) {
  return FadeIn.duration(duration.standard)
    .delay(delayMs)
    .easing(easing('fade') as EasingFunction)
    .reduceMotion(ReduceMotion.Never);
}
const ENTER = enter(0);

export type StateViewProps = {
  icon: IconName;
  title: string;
  /** What happened and what to do, when the title alone doesn't say it. */
  body?: string;
  /** The one visible action, such as "Try again". */
  action?: { label: string; onPress: () => void };
  /** An action only for screen readers, such as "Check again" where pulling is the visible way. */
  accessibilityAction?: { label: string; onActivate: () => void };
  /**
   * How it appears: `fade`, the default, when it replaces content, after `fadeDelayMs`; `none` when
   * it's there from the first frame.
   */
  entering?: 'fade' | 'none';
  fadeDelayMs?: number;
  /** The title's element, for moving a screen reader's focus to it. */
  titleRef?: Ref<HostInstance | null>;
};

export function StateView({
  icon,
  title,
  body,
  action,
  accessibilityAction,
  entering = 'fade',
  fadeDelayMs = 0,
  titleRef,
}: StateViewProps) {
  const { theme } = useUnistyles();
  const appear = entering === 'none' ? undefined : fadeDelayMs > 0 ? enter(fadeDelayMs) : ENTER;
  return (
    <Animated.View entering={appear} style={styles.container}>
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
          <Text
            ref={titleRef}
            style={styles.title}
            accessibilityRole="header"
            textBreakStrategy="balanced"
          >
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
    // A scrollable state can grow past its viewport at accessibility text sizes.
    flexGrow: 1,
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
