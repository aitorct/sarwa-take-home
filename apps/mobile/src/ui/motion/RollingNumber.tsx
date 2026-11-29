// The rolling-digit number from docs/design/motion.md, section 4.2: each digit slot holds a
// strip of the digits 0 to 9, twice over, and only the slots that changed roll. Separators and
// symbols never roll; they fade in and out. No change tint, as plan 002, Decision 9, decides.
import { useEffect, useState } from 'react';
import { Text, View, type LayoutChangeEvent, type StyleProp, type TextStyle } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LayoutAnimationConfig,
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import type { NumberPart } from '@/lib/format';

import { diffSlots, type DigitSlot, type RollMode, type Slot } from './diffSlots';
import { useMotionPreference } from './preference';
import { duration, easing, spring, springToken } from './tokens';

export type RollingNumberProps = {
  /** The formatted number in parts, such as formatPriceParts' output. */
  parts: NumberPart[];
  /** How changed digits roll when `parts` changes: up or down with a tick, the shortest way on a
   * scrub release, or not at all for a snapshot. */
  mode: RollMode;
  /** The full formatted number. Screen readers read it as one element, never as a live region. */
  accessibilityLabel: string;
  /** The text style, such as theme.typography.priceDisplay with a color. */
  style?: StyleProp<TextStyle>;
  /** The most the system's text size may scale the number, so a long price stays on one line. */
  maxFontSizeMultiplier?: number;
};

const STRIP = Array.from({ length: 20 }, (_, index) => index % 10);

function mod10(value: number) {
  'worklet';
  return ((value % 10) + 10) % 10;
}

function textOf(parts: NumberPart[]) {
  return parts.map((part) => part.value).join('');
}

type RollState = {
  text: string;
  parts: NumberPart[];
  slots: Slot[];
  /** Each digit slot's position on its strip, in digit places. It only ever moves by a roll. */
  targets: Record<string, number>;
  animate: boolean;
  /**
   * Counts changes that don't animate and add or remove a slot. Their slots mount afresh under a
   * new key, so no slot rolls, fades or shifts, as a snapshot, a stale price or a scrub's jump asks
   * (motion.md, section 4.2). With the same slots, the digits jump in place instead, so a scrub
   * mounts nothing.
   */
  generation: number;
};

function nextTargets(previous: Record<string, number>, slots: Slot[]): Record<string, number> {
  const targets: Record<string, number> = {};
  for (const slot of slots) {
    if (slot.kind !== 'digit') continue;
    const before = previous[slot.key];
    if (before === undefined) targets[slot.key] = slot.digit;
    else if (slot.steps !== 0) targets[slot.key] = before + slot.steps;
    // No roll: jump to the new digit on the same copy of the strip.
    else targets[slot.key] = before - mod10(before) + slot.digit;
  }
  return targets;
}

function initialState(parts: NumberPart[]): RollState {
  const slots = diffSlots(null, parts, 'none');
  return {
    text: textOf(parts),
    parts,
    slots,
    targets: nextTargets({}, slots),
    animate: false,
    generation: 0,
  };
}

export function RollingNumber({
  parts,
  mode,
  accessibilityLabel,
  style,
  maxFontSizeMultiplier,
}: RollingNumberProps) {
  const reduceMotion = useMotionPreference();
  const [state, setState] = useState(() => initialState(parts));
  const [cell, setCell] = useState<{ width: number; height: number } | null>(null);

  // A new displayed string rolls from the previous one; the same string never moves.
  const text = textOf(parts);
  if (text !== state.text) {
    const rollMode = reduceMotion ? 'none' : mode;
    const slots = diffSlots(state.parts, parts, rollMode);
    const animate = rollMode !== 'none';
    const sameSlots =
      slots.length === state.slots.length &&
      slots.every((slot, index) => slot.key === state.slots[index]?.key);
    setState({
      text,
      parts,
      slots,
      targets: nextTargets(state.targets, slots),
      animate,
      generation: animate || sameSlots ? state.generation : state.generation + 1,
    });
  }

  const onMeasure = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setCell((current) =>
      current?.width === width && current.height === height ? current : { width, height },
    );
  };

  // useMotionPreference decides; Reanimated's own reading of the setting is fixed at launch.
  const layout = reduceMotion ? undefined : digitShift();
  const fadeIn = FadeIn.duration(duration.fast)
    .easing(easing('out'))
    .reduceMotion(ReduceMotion.Never);
  const fadeOut = FadeOut.duration(duration.fast)
    .easing(easing('out'))
    .reduceMotion(ReduceMotion.Never);

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel}
      style={styles.container}
    >
      {/* One digit, measured for the strips' width and line height, which change with font size. */}
      <Text
        style={[style, styles.measure]}
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        onLayout={onMeasure}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        0
      </Text>
      <View
        style={styles.row}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {cell === null ? (
          <Text style={style} maxFontSizeMultiplier={maxFontSizeMultiplier}>
            {state.text}
          </Text>
        ) : (
          // Glyphs fade only as slots change inside a mounted number, never when it unmounts. A
          // change that doesn't animate jumps its digits, or remounts the slots under a new key
          // when it adds or removes one, so nothing moves.
          <LayoutAnimationConfig key={state.generation} skipEntering skipExiting>
            {state.slots.map((slot) =>
              slot.kind === 'digit' ? (
                <DigitColumn
                  key={slot.key}
                  slot={slot}
                  target={state.targets[slot.key]!}
                  animate={state.animate && !reduceMotion}
                  cell={cell}
                  style={style}
                  maxFontSizeMultiplier={maxFontSizeMultiplier}
                  layout={layout}
                  entering={slot.entering ? fadeIn : undefined}
                  exiting={fadeOut}
                />
              ) : (
                <Animated.Text
                  key={slot.key}
                  style={style}
                  maxFontSizeMultiplier={maxFontSizeMultiplier}
                  layout={layout}
                  entering={slot.entering ? fadeIn : undefined}
                  exiting={fadeOut}
                >
                  {slot.text}
                </Animated.Text>
              ),
            )}
          </LayoutAnimationConfig>
        )}
      </View>
    </View>
  );
}

type DigitColumnProps = {
  slot: DigitSlot;
  target: number;
  animate: boolean;
  cell: { width: number; height: number };
  style?: StyleProp<TextStyle>;
  maxFontSizeMultiplier?: number;
  layout?: LinearTransition;
  entering?: FadeIn;
  exiting?: FadeOut;
};

function DigitColumn({
  slot,
  target,
  animate,
  cell,
  style,
  maxFontSizeMultiplier,
  layout,
  entering,
  exiting,
}: DigitColumnProps) {
  // A new slot starts `steps` places back, so it rolls in as it fades in.
  const position = useSharedValue(target - (slot.entering ? slot.steps : 0));

  useEffect(() => {
    position.set(animate ? withSpring(target, spring('digit')) : target);
  }, [animate, position, target]);

  const strip = useAnimatedStyle(() => ({
    transform: [{ translateY: -mod10(position.get()) * cell.height }],
  }));

  return (
    <Animated.View
      style={styles.cell(cell.width, cell.height)}
      layout={layout}
      entering={entering}
      exiting={exiting}
    >
      <Animated.View style={strip}>
        {STRIP.map((digit, index) => (
          <Text
            key={index}
            style={[style, styles.digit(cell.height)]}
            maxFontSizeMultiplier={maxFontSizeMultiplier}
          >
            {digit}
          </Text>
        ))}
      </Animated.View>
    </Animated.View>
  );
}

/** Existing slots shift with the digit spring when a slot enters or leaves. */
function digitShift() {
  const token = springToken('digit');
  const transition = LinearTransition.springify(token.duration);
  if (token.dampingRatio !== undefined) transition.dampingRatio(token.dampingRatio);
  if (token.stiffness !== undefined) transition.stiffness(token.stiffness);
  if (token.damping !== undefined) transition.damping(token.damping);
  if (token.mass !== undefined) transition.mass(token.mass);
  return transition.overshootClamping(1).reduceMotion(ReduceMotion.Never);
}

const styles = StyleSheet.create({
  container: {
    // Numbers stay left to right, even in right-to-left layouts.
    direction: 'ltr',
    // The number hugs its digits at the start of the line its parent lays out, so in a
    // right-to-left layout it sits at the right, with the lines above and below it (record 0014).
    alignSelf: 'flex-start',
  },
  measure: {
    position: 'absolute',
    opacity: 0,
  },
  row: {
    flexDirection: 'row',
  },
  cell: (width: number, height: number) => ({
    width,
    height,
    overflow: 'hidden',
  }),
  digit: (height: number) => ({
    height,
    textAlign: 'center',
  }),
});
