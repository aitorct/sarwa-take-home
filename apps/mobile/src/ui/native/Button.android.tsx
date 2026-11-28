// Android: Material 3's filled button, with the accent and `on-accent` passed explicitly, so
// dynamic color never replaces the brand.
import { Host } from '@expo/ui';
import { Button as ComposeButton, Text } from '@expo/ui/jetpack-compose';
import { useUnistyles } from 'react-native-unistyles';

import type { ButtonProps } from './Button.types';

export function Button({ label, onPress }: ButtonProps) {
  const { theme, rt } = useUnistyles();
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
