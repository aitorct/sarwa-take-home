// The feedback map from docs/design/motion.md, section 3: one semantic name per interaction, with
// its motion token and the system haptic it plays. Features ask for "toggleOn" rather than a raw
// spring and preset. Plan 003, Decision 3, explains the Android choices.

export type FeedbackName =
  | 'swipeThreshold'
  | 'toggleOn'
  | 'toggleOff'
  | 'selection'
  | 'scrubStart'
  | 'scrubBoundary'
  | 'menuOpen';

/** Pulsar's system presets that the map uses. */
export type SystemPreset =
  | 'selection'
  | 'impactLight'
  | 'clockTick'
  | 'contextClick'
  | 'virtualKey'
  | 'toggleOn'
  | 'toggleOff'
  | 'segmentTick'
  | 'gestureStart'
  | 'longPress';

/** The motion token each interaction pairs with. */
export const FEEDBACK_MOTION: Record<FeedbackName, string> = {
  swipeThreshold: 'duration.fast',
  toggleOn: 'spring.pop',
  toggleOff: 'spring.settle',
  selection: 'duration.morph',
  scrubStart: 'duration.fast',
  scrubBoundary: 'none',
  menuOpen: 'native',
};

const IOS: Record<FeedbackName, SystemPreset | null> = {
  swipeThreshold: 'selection',
  toggleOn: 'impactLight',
  toggleOff: 'impactLight',
  selection: 'selection',
  scrubStart: 'impactLight',
  scrubBoundary: 'selection',
  // The system context menu plays its own.
  menuOpen: null,
};

// Android API levels where Pulsar's presets start calling the system.
const ANDROID_11 = 30;
const ANDROID_14 = 34;

/**
 * The system preset an interaction plays. Android uses only presets that go through
 * performHapticFeedback; below the version a preset needs, it uses the one AndroidX's
 * HapticFeedbackConstantsCompat falls back to.
 */
export function presetFor(
  name: FeedbackName,
  platform: 'ios' | 'android',
  androidApiLevel: number,
): SystemPreset | null {
  if (platform === 'ios') return IOS[name];
  const atLeast14 = androidApiLevel >= ANDROID_14;
  switch (name) {
    case 'swipeThreshold':
    case 'scrubBoundary':
      return 'clockTick';
    case 'toggleOn':
      return atLeast14 ? 'toggleOn' : 'contextClick';
    case 'toggleOff':
      return atLeast14 ? 'toggleOff' : 'clockTick';
    case 'selection':
      return atLeast14 ? 'segmentTick' : 'contextClick';
    case 'scrubStart':
      return androidApiLevel >= ANDROID_11 ? 'gestureStart' : 'virtualKey';
    case 'menuOpen':
      return 'longPress';
  }
}

/** Pulsar's native name for a preset, which Settings.preloadPresets takes. */
export function nativePresetName(preset: SystemPreset): string {
  return `System${preset[0]!.toUpperCase()}${preset.slice(1)}`;
}
