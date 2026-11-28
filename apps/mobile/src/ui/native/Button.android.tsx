// Android: Material 3's filled button, with the accent and `on-accent` passed explicitly, so
// dynamic color never replaces the brand; or its outlined button with an accent label.
import { Host } from '@expo/ui';
import { Button as ComposeButton, OutlinedButton, Text } from '@expo/ui/jetpack-compose';
import { useUnistyles } from 'react-native-unistyles';

import type { ButtonProps } from './Button.types';

export function Button({ label, onPress, variant = 'prominent' }: ButtonProps) {
  const { theme, rt } = useUnistyles();
  if (variant === 'bordered') {
    return (
      <Host matchContents colorScheme={rt.themeName}>
        <OutlinedButton onClick={onPress} colors={{ contentColor: theme.colors.accent }}>
          <Text color={theme.colors.accent}>{label}</Text>
        </OutlinedButton>
      </Host>
    );
  }
  return (
    <Host matchContents colorScheme={rt.themeName}>
      <ComposeButton
        onClick={onPress}
        colors={{ containerColor: theme.colors.accent, contentColor: theme.colors.onAccent }}
      >
        <Text color={theme.colors.onAccent}>{label}</Text>
      </ComposeButton>
    </Host>
  );
}
