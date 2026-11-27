// The capsule's mark and text, shared by both platforms. A swap cross-fades over `duration.fast`;
// a mark both messages share keeps its view and stays still. On the capsule's first mount the swap
// fades are skipped, since the whole content fades in with the entrance.
import type { ColorValue, TextLayoutEvent, TextStyle } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LayoutAnimationConfig,
  ReduceMotion,
  type EasingFunction,
} from 'react-native-reanimated';

import { duration, easing } from '@/ui/motion';

import { CapsuleMark, type MarkOffset } from './CapsuleMark';
import type { CapsuleContent } from './StatusCapsule.types';

const SWAP_IN = FadeIn.duration(duration.fast)
  .easing(easing('fade') as EasingFunction)
  .reduceMotion(ReduceMotion.Never);
const SWAP_OUT = FadeOut.duration(duration.fast)
  .easing(easing('fade') as EasingFunction)
  .reduceMotion(ReduceMotion.Never);

/** Text grows with the system's size up to this scale, on at most two lines. */
export const CAPSULE_TEXT_SCALE_CAP = 1.5;

export function CapsuleBody({
  content,
  textStyle,
  colors,
  glyphSize,
  markOffset,
  onLines,
}: {
  content: CapsuleContent;
  textStyle: TextStyle;
  colors: { dot: ColorValue; glyph: ColorValue; live: ColorValue };
  /** The Wi-Fi-slash glyph's size, which differs by platform for the same visible size. */
  glyphSize: number;
  /** How far each mark moves down, in points at 1x text, to center on the capitals. */
  markOffset: MarkOffset;
  /** How many lines the text takes, so the shell can adjust its padding. */
  onLines: (lines: number) => void;
}) {
  const onTextLayout = (event: TextLayoutEvent) =>
    onLines(Math.min(event.nativeEvent.lines.length, 2));
  return (
    <LayoutAnimationConfig skipEntering>
      {/* Keyed by kind, so a mark both messages share keeps its view and stays still. */}
      <Animated.View key={`mark-${content.mark}`} entering={SWAP_IN} exiting={SWAP_OUT}>
        <CapsuleMark
          mark={content.mark}
          glyphSize={glyphSize}
          offset={markOffset}
          dotColor={colors.dot}
          glyphColor={colors.glyph}
          liveColor={colors.live}
        />
      </Animated.View>
      <Animated.Text
        key={`text-${content.key}`}
        entering={SWAP_IN}
        exiting={SWAP_OUT}
        style={textStyle}
        numberOfLines={2}
        maxFontSizeMultiplier={CAPSULE_TEXT_SCALE_CAP}
        onTextLayout={onTextLayout}
      >
        {content.text}
      </Animated.Text>
    </LayoutAnimationConfig>
  );
}
