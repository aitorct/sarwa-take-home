// The sample status capsule for plan 003's checks, rendered in the app-level slot: Liquid Glass on
// iOS, with its solid fallback, and a Material snackbar on Android. Its motion follows
// docs/design/motion.md, section 4.9. Plans 005 and 006 build the real capsule.
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';

import { duration, spring, timing, useMotionPreference } from '@/ui/motion';

import { useCapsuleSample, type CapsuleSample } from './capsuleSample';

const RISE = 16;
const GLASS = Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

export function SampleCapsule() {
  const { t } = useTranslation();
  const sample = useCapsuleSample();
  const reducedMotion = useMotionPreference();
  // The last message stays while the capsule leaves.
  const [message, setMessage] = useState<Exclude<CapsuleSample, null>>('reconnecting');
  const visible = sample !== null;
  const offset = useSharedValue(RISE);
  const opacity = useSharedValue(0);
  const contentOpacity = useSharedValue(0);

  // Mounted while visible or leaving. The glass mounts without its effect and gains it a frame
  // later, so iOS animates it in.
  const [mounted, setMounted] = useState(false);
  const [glassReady, setGlassReady] = useState(false);
  if (sample && sample !== message) setMessage(sample);
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (!visible || !mounted) return;
    const frame = requestAnimationFrame(() => setGlassReady(true));
    return () => cancelAnimationFrame(frame);
  }, [visible, mounted]);

  useEffect(() => {
    const unmount = () => {
      setMounted(false);
      setGlassReady(false);
    };
    if (visible) {
      if (reducedMotion) {
        offset.set(0);
        opacity.set(withTiming(1, timing(duration.standard, 'fade')));
        contentOpacity.set(1);
      } else {
        offset.set(withSpring(0, spring('capsule')));
        opacity.set(1);
        contentOpacity.set(withTiming(1, timing(duration.fast, 'fade')));
      }
    } else {
      if (!reducedMotion) offset.set(withTiming(RISE, timing(duration.standard, 'out')));
      opacity.set(
        withTiming(0, timing(duration.standard, 'fade'), (finished) => {
          if (finished) scheduleOnRN(unmount);
        }),
      );
      contentOpacity.set(withTiming(0, timing(duration.standard, 'fade')));
    }
  }, [visible, reducedMotion, offset, opacity, contentOpacity]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: offset.get() }],
  }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: contentOpacity.get() }));

  if (!mounted) return null;

  const content = (
    <Animated.View style={[styles.content, contentStyle]}>
      <View style={styles.dot} />
      <Text style={styles.text}>{t(`capsule.${message}`)}</Text>
    </Animated.View>
  );

  return (
    <Animated.View style={[styles.container, containerStyle]} pointerEvents="none">
      {Platform.OS === 'android' ? (
        <View style={styles.snackbar}>{content}</View>
      ) : GLASS ? (
        // The glass itself never fades: its style animates in and out.
        <GlassView
          style={styles.capsule}
          glassEffectStyle={{
            style: visible && glassReady ? 'regular' : 'none',
            animate: true,
            animationDuration: (visible ? duration.fast : duration.standard) / 1000,
          }}
        >
          {content}
        </GlassView>
      ) : (
        <View style={[styles.capsule, styles.solid]}>{content}</View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    alignSelf: Platform.OS === 'android' ? 'stretch' : 'center',
  },
  capsule: {
    borderRadius: theme.radius.capsule,
    paddingHorizontal: theme.space[4],
    paddingVertical: theme.space[2],
  },
  solid: {
    backgroundColor: theme.colors.surfaceElevated,
  },
  snackbar: {
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: theme.radius.snackbar,
    paddingHorizontal: theme.space[4],
    backgroundColor: theme.colors.inverseSurface,
    boxShadow: theme.shadow.overlay,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[2],
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor:
      Platform.OS === 'android' ? theme.colors.onInverseSecondary : theme.colors.textTertiary,
  },
  text: {
    ...theme.typography.capsule,
    color: Platform.OS === 'android' ? theme.colors.onInverseSurface : theme.colors.textPrimary,
  },
}));
