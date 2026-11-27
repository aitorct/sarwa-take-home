// The pure diff behind the rolling digits in docs/design/motion.md, section 4.2. It turns a
// formatted number's parts into slots, keyed by place value from the decimal separator rather
// than by position in the string, and says how far each digit rolls.
import type { NumberPart } from '@/lib/format/numbers';

/**
 * How changed digits roll: up or down with a live tick, like an odometer; the shortest way, at
 * most five places, when a scrub is released; or not at all, for a snapshot or reduced motion.
 */
export type RollMode = 'up' | 'down' | 'shortest' | 'none';

export type DigitSlot = {
  kind: 'digit';
  key: string;
  digit: number;
  /** Signed digit places to roll into `digit`: positive rolls up. Zero means no movement. */
  steps: number;
  /** The slot is new, such as a leading digit when the count grows. */
  entering: boolean;
};

export type StaticSlot = {
  kind: 'static';
  /** Includes the text, so a changed separator or symbol enters as a new slot. */
  key: string;
  text: string;
  entering: boolean;
};

export type Slot = DigitSlot | StaticSlot;

/** The number of places a digit rolls from `from` to `to`. */
export function rollSteps(from: number, to: number, mode: RollMode): number {
  if (from === to || mode === 'none') return 0;
  const upward = (to - from + 10) % 10;
  if (mode === 'up') return upward;
  if (mode === 'down') return upward - 10;
  return upward > 5 ? upward - 10 : upward;
}

type Glyph =
  { kind: 'digit'; key: string; digit: number } | { kind: 'static'; key: string; text: string };

const DIGIT_PARTS = new Set(['integer', 'fraction']);

/** Splits parts into glyphs keyed by place value: i0 is the units, f1 the tenths. */
function glyphsOf(parts: NumberPart[]): Glyph[] {
  const integerDigits = parts
    .filter((part) => part.type === 'integer')
    .reduce((count, part) => count + part.value.length, 0);
  let place = integerDigits;
  let fraction = 0;
  let seenDigit = false;
  const glyphs: Glyph[] = [];
  // Repeated static glyphs, such as the two spaces in "350 mil M US$", are numbered in order.
  const repeats = new Map<string, number>();

  for (const part of parts) {
    if (DIGIT_PARTS.has(part.type)) {
      seenDigit = true;
      for (const character of part.value) {
        if (part.type === 'integer') {
          place -= 1;
          glyphs.push({ kind: 'digit', key: `i${place}`, digit: Number(character) });
        } else {
          fraction += 1;
          glyphs.push({ kind: 'digit', key: `f${fraction}`, digit: Number(character) });
        }
      }
    } else if (part.type === 'group') {
      // A group separator sits after the digit at `place`, so it keeps its key as digits grow.
      glyphs.push({ kind: 'static', key: `group${place}:${part.value}`, text: part.value });
    } else {
      // Currency, signs, the decimal separator, compact suffixes and spaces, by their side.
      const side = seenDigit ? 'after' : 'before';
      const base = `${part.type}-${side}:${part.value}`;
      const count = repeats.get(base) ?? 0;
      repeats.set(base, count + 1);
      glyphs.push({
        kind: 'static',
        key: count === 0 ? base : `${base}#${count}`,
        text: part.value,
      });
    }
  }
  return glyphs;
}

/** How far a new slot rolls as it fades in: one place, upward unless the tick goes down. */
function enteringSteps(mode: RollMode): number {
  if (mode === 'none') return 0;
  return mode === 'down' ? -1 : 1;
}

/**
 * The slots for `next`, in visual order. With no previous parts, such as when a screen opens,
 * nothing rolls or enters.
 */
export function diffSlots(prev: NumberPart[] | null, next: NumberPart[], mode: RollMode): Slot[] {
  const previous = new Map((prev ? glyphsOf(prev) : []).map((glyph) => [glyph.key, glyph]));
  return glyphsOf(next).map((glyph) => {
    const before = previous.get(glyph.key);
    const entering = prev !== null && before === undefined;
    if (glyph.kind === 'static') return { ...glyph, entering };
    if (entering) return { ...glyph, steps: enteringSteps(mode), entering };
    const from = before?.kind === 'digit' ? before.digit : glyph.digit;
    return { ...glyph, steps: rollSteps(from, glyph.digit, mode), entering };
  });
}
