// iOS: SwiftUI's bordered prominent button at the large control size, tinted with the accent. The
// label is drawn in `on-accent` rather than the system's white, which reaches only 3.22:1 on the
// dark theme's accent. The bordered variant draws the accent label on the system's light tint of
// the accent.
import { Host } from '@expo/ui';
import { Button as SwiftUIButton, Text } from '@expo/ui/swift-ui';
import { buttonStyle, controlSize, foregroundStyle, tint } from '@expo/ui/swift-ui/modifiers';
import { useUnistyles } from 'react-native-unistyles';

import type { ButtonProps } from './Button.types';

export function Button({ label, onPress, variant = 'prominent' }: ButtonProps) {
  const { theme, rt } = useUnistyles();
  const prominent = variant === 'prominent';
  return (
    <Host matchContents colorScheme={rt.themeName}>
      <SwiftUIButton
        onPress={onPress}
        modifiers={[
          buttonStyle(prominent ? 'borderedProminent' : 'bordered'),
          controlSize('large'),
          tint(theme.colors.accent),
        ]}
      >
        <Text
          modifiers={[foregroundStyle(prominent ? theme.colors.onAccent : theme.colors.accent)]}
        >
          {label}
        </Text>
      </SwiftUIButton>
    </Host>
  );
}
