import { Platform } from 'react-native';
import { Presets, Settings } from 'react-native-pulsar';
import { scheduleOnRN } from 'react-native-worklets';

import {
  FEEDBACK_MOTION,
  nativePresetName,
  presetFor,
  type FeedbackName,
  type SystemPreset,
} from './feedbackMap';

// Pulsar's presets are worklets, so the map's play functions work on both threads.
const PLAYERS: Record<SystemPreset, () => void> = {
  selection: Presets.System.selection,
  impactLight: Presets.System.impactLight,
  clockTick: Presets.System.Android.clockTick,
  contextClick: Presets.System.Android.contextClick,
  virtualKey: Presets.System.Android.virtualKey,
  toggleOn: Presets.System.Android.toggleOn,
  toggleOff: Presets.System.Android.toggleOff,
  segmentTick: Presets.System.Android.segmentTick,
  gestureStart: Presets.System.Android.gestureStart,
  longPress: Presets.System.Android.longPress,
};

const silent = () => {
  'worklet';
};

/** A haptic that played: the interaction and the system preset it played. */
export type PlayedFeedback = { name: FeedbackName; preset: SystemPreset };

const playedListeners = new Set<(played: PlayedFeedback) => void>();

/**
 * Hears every haptic played, in development builds only, for the gallery's log and the app's
 * development log, which is how the iOS simulator's haptics are checked. Returns the function that
 * stops this listener; passing nothing stops them all.
 */
export function onFeedbackPlayed(listener?: (played: PlayedFeedback) => void): () => void {
  if (!listener) {
    playedListeners.clear();
    return () => undefined;
  }
  playedListeners.add(listener);
  return () => {
    playedListeners.delete(listener);
  };
}

function reportPlayed(name: FeedbackName, preset: SystemPreset) {
  for (const listener of playedListeners) listener({ name, preset });
}

/** A preset's player, which in development also reports what it played, from either thread. */
function player(name: FeedbackName, preset: SystemPreset): () => void {
  const play = PLAYERS[preset];
  if (!__DEV__) return play;
  return () => {
    'worklet';
    play();
    scheduleOnRN(reportPlayed, name, preset);
  };
}

const PLATFORM = Platform.OS === 'android' ? 'android' : 'ios';
const ANDROID_API_LEVEL = Platform.OS === 'android' ? Number(Platform.Version) : 0;

const PRESETS = Object.fromEntries(
  (Object.keys(FEEDBACK_MOTION) as FeedbackName[]).map((name) => [
    name,
    presetFor(name, PLATFORM, ANDROID_API_LEVEL),
  ]),
) as Record<FeedbackName, SystemPreset | null>;

export type Feedback = {
  /** The motion token the interaction pairs with. */
  motion: string;
  /** Plays the interaction's haptic. Callable from a worklet. */
  play: () => void;
};

/** This device's feedback map. */
export const feedback = Object.fromEntries(
  (Object.keys(PRESETS) as FeedbackName[]).map((name) => {
    const preset = PRESETS[name];
    return [name, { motion: FEEDBACK_MOTION[name], play: preset ? player(name, preset) : silent }];
  }),
) as Record<FeedbackName, Feedback>;

/**
 * Runs once at startup. It preloads every preset the map uses, which also turns on Pulsar's
 * cache. On Android it turns off Pulsar's own engine, so haptics only ever go through the system
 * call and respect the touch feedback setting on every version.
 */
export function prepareFeedback(): void {
  const presets = [...new Set(Object.values(PRESETS))].filter(
    (preset): preset is SystemPreset => preset !== null,
  );
  Settings.preloadPresets(presets.map(nativePresetName));
  if (PLATFORM === 'android') Settings.enableHaptics(false);
}
