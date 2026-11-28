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

describe('the played-haptics report', () => {
  afterEach(() => {
    jest.requireActual<typeof import('../feedback')>('../feedback').onFeedbackPlayed();
  });

  it('reports each haptic played in development, with its preset, until stopped', async () => {
    const { feedback, onFeedbackPlayed } =
      jest.requireActual<typeof import('../feedback')>('../feedback');
    const played: unknown[] = [];
    onFeedbackPlayed((entry) => played.push(entry));

    feedback.toggleOn.play();
    feedback.swipeThreshold.play();
    // The system menu plays its own haptic on iOS, so the map plays none and reports none.
    feedback.menuOpen.play();
    // Reports reach the JavaScript thread through scheduleOnRN, which Jest runs as a microtask.
    await Promise.resolve();
    expect(played).toEqual([
      { name: 'toggleOn', preset: 'impactLight' },
      { name: 'swipeThreshold', preset: 'selection' },
    ]);

    onFeedbackPlayed();
    feedback.toggleOff.play();
    await Promise.resolve();
    expect(played).toHaveLength(2);
  });
});
