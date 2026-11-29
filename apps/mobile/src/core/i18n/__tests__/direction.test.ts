import { act, renderHook } from '@testing-library/react-native';
import { reloadAppAsync } from 'expo';
import { getLocales } from 'expo-localization';
import * as SplashScreen from 'expo-splash-screen';
import { AppState, I18nManager, Platform, type AppStateStatus } from 'react-native';

import { setLogSink, type LogRecord } from '@/core/logging';
import { storage } from '@/core/storage';

import {
  resetDirectionForTests,
  syncLayoutDirection,
  textDirectionOf,
  useDirectionReloadPending,
  watchLanguage,
} from '../direction';

jest.mock('expo', () => ({ reloadAppAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve()),
  hideAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('expo-localization', () => ({ getLocales: jest.fn() }));

const reload = jest.mocked(reloadAppAsync);
const locales = jest.mocked(getLocales);
const WANTED_KEY = 'layout-direction.wanted';

function onPlatform(os: 'ios' | 'android', runningRTL: boolean) {
  jest.replaceProperty(Platform, 'OS', os);
  jest.replaceProperty(I18nManager, 'isRTL', runningRTL);
}

function phoneIn(languageTag: string) {
  locales.mockReturnValue([
    { languageTag, languageCode: languageTag.split('-')[0]! } as ReturnType<typeof getLocales>[0],
  ]);
}

let records: LogRecord[];
let allowRTL: jest.SpyInstance;
let forceRTL: jest.SpyInstance;

beforeEach(() => {
  resetDirectionForTests();
  storage.clearAll();
  reload.mockClear();
  reload.mockImplementation(() => Promise.resolve());
  jest.mocked(SplashScreen.preventAutoHideAsync).mockClear();
  jest.mocked(SplashScreen.hideAsync).mockClear();
  allowRTL = jest.spyOn(I18nManager, 'allowRTL').mockImplementation(() => undefined);
  forceRTL = jest.spyOn(I18nManager, 'forceRTL').mockImplementation(() => undefined);
  records = [];
  setLogSink((record) => records.push(record));
});

afterEach(() => {
  setLogSink(null);
  jest.restoreAllMocks();
});

const warnings = () => records.filter((record) => record.level === 'warn');

describe('syncLayoutDirection on iOS', () => {
  it('leaves the direction to iOS, which follows the app localization', () => {
    onPlatform('ios', true);
    syncLayoutDirection('ar');
    expect(allowRTL).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
    expect(warnings()).toHaveLength(0);
  });

  it('warns, without reloading, when the direction doesn’t match the language', () => {
    onPlatform('ios', true);
    syncLayoutDirection('en');
    expect(reload).not.toHaveBeenCalled();
    expect(warnings()).toHaveLength(1);
  });
});

describe('syncLayoutDirection on Android', () => {
  it('pins the language’s direction and carries on when the run already matches', () => {
    onPlatform('android', true);
    syncLayoutDirection('ar');
    expect(allowRTL).toHaveBeenCalledWith(true);
    expect(forceRTL).toHaveBeenCalledWith(true);
    expect(reload).not.toHaveBeenCalled();
  });

  it('reloads once behind the splash screen when a phone language without a catalog mirrors English', () => {
    onPlatform('android', true);
    syncLayoutDirection('en');
    expect(allowRTL).toHaveBeenCalledWith(false);
    expect(forceRTL).toHaveBeenCalledWith(false);
    expect(storage.getString(WANTED_KEY)).toBe('ltr');
    expect(SplashScreen.preventAutoHideAsync).toHaveBeenCalled();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('clears the asked direction once a run starts in it', () => {
    onPlatform('android', false);
    storage.set(WANTED_KEY, 'ltr');
    syncLayoutDirection('en');
    expect(storage.getString(WANTED_KEY)).toBeUndefined();
    expect(reload).not.toHaveBeenCalled();
  });

  it('warns rather than reloading again when the pin didn’t apply', () => {
    onPlatform('android', true);
    storage.set(WANTED_KEY, 'ltr');
    syncLayoutDirection('en');
    expect(reload).not.toHaveBeenCalled();
    expect(warnings()).toHaveLength(1);
    expect(storage.getString(WANTED_KEY)).toBeUndefined();
  });
});

describe('useDirectionReloadPending', () => {
  it('renders nothing while the reload is on its way', async () => {
    onPlatform('android', true);
    syncLayoutDirection('en');
    const { result } = await renderHook(() => useDirectionReloadPending());
    expect(result.current).toBe(true);
  });

  it('retries a refused reload once, then shows the app with a warning', async () => {
    onPlatform('android', true);
    reload.mockImplementation(() => Promise.reject(new Error('No current activity')));
    syncLayoutDirection('en');
    const { result } = await renderHook(() => useDirectionReloadPending());
    // The first refusal, then the retry's.
    await act(async () => {});
    await act(async () => {});
    expect(reload).toHaveBeenCalledTimes(2);
    expect(SplashScreen.hideAsync).toHaveBeenCalled();
    expect(result.current).toBe(false);
    expect(warnings()).toHaveLength(1);
  });
});

describe('watchLanguage', () => {
  let listener: (state: AppStateStatus) => void;

  beforeEach(() => {
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      listener = handler;
      return { remove: jest.fn() };
    });
  });

  it('does nothing on return when the language is the same', () => {
    onPlatform('android', false);
    phoneIn('en-US');
    watchLanguage('en');
    listener('active');
    expect(reload).not.toHaveBeenCalled();
  });

  it('pins the new direction on Android before reloading for a new language', () => {
    onPlatform('android', false);
    phoneIn('ar-AE');
    watchLanguage('en');
    listener('active');
    expect(forceRTL).toHaveBeenCalledWith(true);
    expect(storage.getString(WANTED_KEY)).toBe('rtl');
    expect(reload).toHaveBeenCalledTimes(1);
    expect(forceRTL.mock.invocationCallOrder[0]).toBeLessThan(reload.mock.invocationCallOrder[0]!);
  });

  it('reloads once, even when the app returns again while the reload is on its way', () => {
    onPlatform('android', false);
    phoneIn('ar-AE');
    watchLanguage('en');
    listener('active');
    listener('active');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads between two left-to-right languages without asking for a direction', () => {
    onPlatform('android', false);
    phoneIn('es-ES');
    watchLanguage('en');
    listener('active');
    expect(storage.getString(WANTED_KEY)).toBeUndefined();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('only reloads on iOS, which takes the direction from the language itself', () => {
    onPlatform('ios', false);
    phoneIn('ar-AE');
    watchLanguage('en');
    listener('active');
    expect(forceRTL).not.toHaveBeenCalled();
    expect(reload).toHaveBeenCalledTimes(1);
  });
});

describe('textDirectionOf', () => {
  it('reads an app language in its own direction, with or without a region', () => {
    expect(textDirectionOf('ar')).toBe('rtl');
    expect(textDirectionOf('ar-AE')).toBe('rtl');
    expect(textDirectionOf('AR')).toBe('rtl');
    expect(textDirectionOf('en')).toBe('ltr');
    expect(textDirectionOf('es-MX')).toBe('ltr');
  });

  it('reads other right-to-left languages right to left, and any other language left to right', () => {
    expect(textDirectionOf('he')).toBe('rtl');
    expect(textDirectionOf('fa-IR')).toBe('rtl');
    expect(textDirectionOf('ar-u-nu-latn')).toBe('rtl');
    expect(textDirectionOf('fr')).toBe('ltr');
    expect(textDirectionOf('')).toBe('ltr');
  });
});
