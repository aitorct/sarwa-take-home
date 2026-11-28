// The detail header's star: an outline when the stock isn't watched and a filled star in the accent
// when it is, at the same outer edge, so the shape carries the state, not only the color. It's the
// one place the user acts on in the header, so it animates as docs/design/motion.md, section 4.3,
// specifies: a press-in, then a pop when watching or a quieter shrink when unwatching. A change
// from anywhere else switches it at once. The detail screen hosts it in its native header.
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Icon } from '@/ui/icons';
import { duration, feedback, spring, timing, useMotionPreference } from '@/ui/motion';

import { toggleWatched, useIsWatched } from './store';

/** The star's size: SF Symbols' 17 points in iOS's glass item, Material's 24 dp icon on Android. */
const STAR = Platform.select({ ios: 17, default: 24 });
/** The touch target: 44 points on iOS, 48 dp on Android. */
const TARGET = Platform.select({ ios: 44, default: 48 });

/** The scales motion.md, section 4.3, gives the star's glyphs. */
export const HEADER_STAR = {
  pressed: 0.9,
  pressedReduced: 0.6,
  filledFrom: 0.7,
  filledOut: 0.6,
  outlineFrom: 0.85,
} as const;

type Glyph = { scale: SharedValue<number>; opacity: SharedValue<number> };

function useGlyph(visible: boolean): Glyph {
  return { scale: useSharedValue(1), opacity: useSharedValue(visible ? 1 : 0) };
}

/** Shows `glyph` at rest, at once. */
function rest(glyph: Glyph, visible: boolean) {
  glyph.scale.set(1);
  glyph.opacity.set(visible ? 1 : 0);
}

export function HeaderStar({ id, name }: { id: string; name: string }) {
  const { t } = useTranslation('watchlist');
  const { theme } = useUnistyles();
  const watched = useIsWatched(id);
  const reduced = useMotionPreference();

  const filled = useGlyph(watched);
  const outline = useGlyph(!watched);
  // Set by a press, so only the change this star made animates.
  const pressedTo = useRef<boolean | null>(null);
  const shown = useRef(watched);

  useEffect(() => {
    if (shown.current === watched) return;
    shown.current = watched;
    const animate = pressedTo.current === watched;
    pressedTo.current = null;
    if (!animate) {
      rest(filled, watched);
      rest(outline, !watched);
      return;
    }
    const fade = timing(duration.fast, 'out');
    if (reduced) {
      // A cross-fade, with no scale.
      filled.scale.set(1);
      outline.scale.set(1);
      filled.opacity.set(withTiming(watched ? 1 : 0, fade));
      outline.opacity.set(withTiming(watched ? 0 : 1, fade));
      return;
    }
    // The outgoing glyph keeps its press-in scale while it leaves, and the incoming one runs its
    // own spring, so the two never multiply.
    if (watched) {
      filled.scale.set(HEADER_STAR.filledFrom);
      filled.scale.set(withSpring(1, spring('pop')));
      filled.opacity.set(0);
      filled.opacity.set(withTiming(1, fade));
      outline.opacity.set(withTiming(0, fade));
    } else {
      filled.scale.set(withTiming(HEADER_STAR.filledOut, fade));
      filled.opacity.set(withTiming(0, fade));
      outline.scale.set(HEADER_STAR.outlineFrom);
      outline.scale.set(withSpring(1, spring('settle')));
      outline.opacity.set(0);
      outline.opacity.set(withTiming(1, fade));
    }
  }, [watched, reduced, filled, outline]);

  const filledStyle = useAnimatedStyle(() => ({
    opacity: filled.opacity.get(),
    transform: [{ scale: filled.scale.get() }],
  }));
  const outlineStyle = useAnimatedStyle(() => ({
    opacity: outline.opacity.get(),
    transform: [{ scale: outline.scale.get() }],
  }));

  // Press-in acts on the glyph showing: it shrinks, or dims under reduced motion. On iOS the glass
  // header item already responds to the touch, so the app adds no press response of its own there
  // (plan 007, check 7's first fallback), and keeps the pop.
  const onPressIn = () => {
    if (Platform.OS === 'ios') return;
    const glyph = watched ? filled : outline;
    if (reduced) {
      glyph.opacity.set(withTiming(HEADER_STAR.pressedReduced, timing(duration.press, 'out')));
    } else {
      glyph.scale.set(withTiming(HEADER_STAR.pressed, timing(duration.press, 'out')));
    }
  };
  // Press-out comes before the press itself, so it returns the glyph to rest, and a press that
  // commits stops that return at once, keeping the outgoing glyph at its press-in scale.
  const onPressOut = () => {
    if (Platform.OS === 'ios') return;
    const glyph = watched ? filled : outline;
    if (reduced) glyph.opacity.set(withTiming(1, timing(duration.fast, 'out')));
    else glyph.scale.set(withSpring(1, spring('settle')));
  };
  const onPress = () => {
    const next = !watched;
    cancelAnimation((watched ? filled : outline).scale);
    pressedTo.current = next;
    toggleWatched(id);
    (next ? feedback.toggleOn : feedback.toggleOff).play();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      accessibilityRole="button"
      accessibilityLabel={t(watched ? 'actions.removeNamed' : 'actions.addNamed', { name })}
      // Material 3's state layer for an icon button: text-primary at 10%, borderless.
      android_ripple={{ color: `${theme.colors.textPrimary}1A`, borderless: true, radius: 20 }}
      style={styles.target}
    >
      <Animated.View style={[styles.layer, outlineStyle]}>
        <Icon name="starOff" size={STAR} color={theme.colors.textPrimary} maxScale={1} />
      </Animated.View>
      <Animated.View style={[styles.layer, filledStyle]}>
        <Icon name="starOn" size={STAR} color={theme.colors.accent} maxScale={1} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: {
    width: TARGET,
    height: TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  layer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
