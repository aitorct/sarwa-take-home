import { nativePresetName, presetFor, type FeedbackName } from '../feedbackMap';

const NAMES: FeedbackName[] = [
  'swipeThreshold',
  'toggleOn',
  'toggleOff',
  'selection',
  'scrubStart',
  'scrubBoundary',
  'menuOpen',
];

function mapFor(platform: 'ios' | 'android', apiLevel = 0) {
  return Object.fromEntries(NAMES.map((name) => [name, presetFor(name, platform, apiLevel)]));
}

describe('the feedback map', () => {
  it('uses UIKit feedback generators on iOS, and lets the system menu play its own', () => {
    expect(mapFor('ios')).toEqual({
      swipeThreshold: 'selection',
      toggleOn: 'impactLight',
      toggleOff: 'impactLight',
      selection: 'selection',
      scrubStart: 'impactLight',
      scrubBoundary: 'selection',
      menuOpen: null,
    });
  });

  it('uses the Android 14 presets from API level 34', () => {
    expect(mapFor('android', 34)).toEqual({
      swipeThreshold: 'clockTick',
      toggleOn: 'toggleOn',
      toggleOff: 'toggleOff',
      selection: 'segmentTick',
      scrubStart: 'gestureStart',
      scrubBoundary: 'clockTick',
      menuOpen: 'longPress',
    });
  });

  it("uses AndroidX's fallbacks below Android 14", () => {
    expect(mapFor('android', 33)).toEqual({
      swipeThreshold: 'clockTick',
      toggleOn: 'contextClick',
      toggleOff: 'clockTick',
      selection: 'contextClick',
      scrubStart: 'gestureStart',
      scrubBoundary: 'clockTick',
      menuOpen: 'longPress',
    });
  });

  it('starts a scrub with virtualKey below Android 11', () => {
    expect(presetFor('scrubStart', 'android', 29)).toBe('virtualKey');
    expect(presetFor('scrubStart', 'android', 30)).toBe('gestureStart');
  });

  it("names presets as Pulsar's preload expects", () => {
    expect(nativePresetName('clockTick')).toBe('SystemClockTick');
    expect(nativePresetName('impactLight')).toBe('SystemImpactLight');
  });
});
