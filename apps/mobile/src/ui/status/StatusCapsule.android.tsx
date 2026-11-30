// Android: a Material 3 snackbar, full width inside 16 dp margins, 48 dp tall on one line and 68
// on two, on `inverse-surface` with Material's extra-small corner and the overlay shadow. The whole
// snackbar fades with its content, composited offscreen so its translucent frames stay cheap.
import { useState } from 'react';
import Animated from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { CapsuleBody } from './CapsuleBody';
import type { StatusCapsuleProps } from './StatusCapsule.types';
import { useCapsuleMotion } from './useCapsuleMotion';

// `wifi_off` at 14 dp stands about 13 dp tall, as on the `status-capsule` card.
const GLYPH_SIZE = 14;
// The capitals' center sits a third of a dp above the line box's, and Material Symbols draws
// `wifi_off` another 0.4 dp low in its em square, measured on device.
const MARK_OFFSET = { dot: -0.33, glyph: -0.71 };

export function StatusCapsule({ content, onInsetChange }: StatusCapsuleProps) {
  // Reading the tokens subscribes this shell to theme changes even before its first message.
  const { colors, shadow } = useUnistyles().theme;
  // How many lines the text takes, for the padding.
  const [lines, setLines] = useState(1);
  const { shown, onLayout, containerStyle, contentStyle } = useCapsuleMotion(
    content,
    onInsetChange,
  );
  if (!shown) return null;

  return (
    <Animated.View
      testID="capsule-layout"
      // Pass the current theme values to the animated surface and label on every theme change.
      style={[
        styles.snackbar(lines),
        { backgroundColor: colors.inverseSurface, boxShadow: shadow.overlay },
        containerStyle,
        contentStyle,
      ]}
      onLayout={onLayout}
      needsOffscreenAlphaCompositing
      renderToHardwareTextureAndroid
      accessible
      accessibilityRole="text"
      accessibilityLabel={shown.spokenText}
      // It takes touches, so a tap on it never opens the row underneath.
      onStartShouldSetResponder={() => true}
    >
      <CapsuleBody
        content={shown}
        textStyle={styles.text(colors.onInverseSurface)}
        colors={{
          dot: colors.onInverseSecondary,
          glyph: colors.onInverseSecondary,
          live: colors.inverseAccent,
        }}
        glyphSize={GLYPH_SIZE}
        markOffset={MARK_OFFSET}
        onLines={setLines}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create((theme) => ({
  snackbar: (lines: number) => ({
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    minHeight: lines > 1 ? 68 : 48,
    paddingHorizontal: theme.space[4],
    paddingVertical: theme.space[2],
    borderRadius: theme.radius.snackbar,
  }),
  text: (color: string) => ({ ...theme.typography.capsule, color, flexShrink: 1 }),
}));
