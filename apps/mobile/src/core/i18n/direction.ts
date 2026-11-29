// The layout direction follows the language the app resolved, never a phone language the app has
// no catalog for (record 0014, plan 011, Decisions 5 and 6).
//
// iOS already takes React Native's direction from the app's localization, so it's only checked.
// Android takes it from the configuration's first locale, so a Hebrew phone would mirror the
// English catalog: the app pins it with allowRTL and forceRTL, which apply after a reload. The
// reload runs behind the splash screen, while the root layout renders nothing. React Native reads
// the direction once, so `I18nManager.isRTL` is the direction this run started with.
import { reloadAppAsync } from 'expo';
import { getLocales } from 'expo-localization';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState, I18nManager, Platform, type NativeEventSubscription } from 'react-native';

import { createLogger } from '@/core/logging';
import { storage } from '@/core/storage';
import { DEFAULT_FORMATTING_LOCALES, isRightToLeft } from '@/lib/format';

import { LANGUAGES, resolveLocaleSettings, type Language } from './resolve';

export type LayoutDirection = 'ltr' | 'rtl';

const log = createLogger('direction');

/** The direction the app asked for before its last reload, so a reload that didn't apply it ends. */
const WANTED_KEY = 'layout-direction.wanted';

/** The direction a catalog language reads in: its formatting locale's, so one list decides both. */
export function directionOf(language: Language): LayoutDirection {
  return isRightToLeft(DEFAULT_FORMATTING_LOCALES[language]) ? 'rtl' : 'ltr';
}

/**
 * The direction text in a language reads in, from its tag's language subtag: an app language's
 * direction, right to left for the other right-to-left languages, and left to right otherwise
 * (record 0015).
 */
export function textDirectionOf(tag: string): LayoutDirection {
  const subtag = tag.split('-')[0]?.toLowerCase() ?? '';
  const language = LANGUAGES.find((candidate) => candidate === subtag);
  if (language !== undefined) return directionOf(language);
  return RIGHT_TO_LEFT_LANGUAGES.has(subtag) ? 'rtl' : 'ltr';
}

/**
 * Languages without a catalog that read right to left, so text a server sends in one of them, which
 * the app never asks for, still reads in its own direction: Hebrew (with its old code), Persian,
 * Urdu, Pashto, Sindhi, Uyghur, Yiddish, Dhivehi and Central Kurdish.
 */
const RIGHT_TO_LEFT_LANGUAGES = new Set([
  'he',
  'iw',
  'fa',
  'ur',
  'ps',
  'sd',
  'ug',
  'yi',
  'dv',
  'ckb',
]);

/** The direction this run of the app started with. */
export function runningDirection(): LayoutDirection {
  return I18nManager.isRTL ? 'rtl' : 'ltr';
}

// Whether a reload is on its way: 'pending' while it's asked for, 'failed' once it was refused.
type ReloadState = 'none' | 'pending' | 'failed';
let reloadState: ReloadState = 'none';
let retried = false;
const listeners = new Set<() => void>();

function setReloadState(next: ReloadState): void {
  reloadState = next;
  for (const listener of listeners) listener();
}

function reload(reason: string): void {
  setReloadState('pending');
  // Keeps the splash screen up until the new run renders, so no frame shows the old direction.
  SplashScreen.preventAutoHideAsync().catch(() => undefined);
  reloadAppAsync(reason).catch((error: unknown) => {
    // Android's reload needs the current activity, which may not exist yet while the bundle first
    // runs. The root layout retries once it mounts.
    log.info('The reload was refused; the root layout retries it', String(error));
    setReloadState('failed');
  });
}

/** Pins Android's direction to the language's, which applies from the next run. */
function pin(direction: LayoutDirection): void {
  const rtl = direction === 'rtl';
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
}

/**
 * Makes the layout direction match the app's language, at launch. On Android it pins the direction
 * and, when this run started in the other one, reloads once. A device that ignores the pin logs a
 * warning after one reload and carries on, rather than reloading again.
 */
export function syncLayoutDirection(language: Language): void {
  const wanted = directionOf(language);
  const running = runningDirection();
  if (Platform.OS !== 'android') {
    if (running !== wanted) log.warn(`The layout runs ${running} for ${language}, not ${wanted}`);
    return;
  }
  pin(wanted);
  const asked = storage.getString(WANTED_KEY);
  storage.remove(WANTED_KEY);
  if (running === wanted) return;
  if (asked === wanted) {
    log.warn(`The layout stayed ${running} after a reload for ${wanted}`);
    return;
  }
  storage.set(WANTED_KEY, wanted);
  reload(`Layout direction ${wanted}`);
}

let appState: NativeEventSubscription | undefined;

/**
 * Reloads the app when it returns to the foreground in another language, which on Android arrives
 * while the app keeps running. The new direction is pinned first, so the next run starts in it.
 * The root layout renders nothing until the reload lands: Fabric reads the pinned direction on
 * its next layout, so the old screen could otherwise half-flip.
 */
export function watchLanguage(current: Language): void {
  appState?.remove();
  appState = AppState.addEventListener('change', (state) => {
    if (state !== 'active' || reloadState !== 'none') return;
    const { language } = resolveLocaleSettings(getLocales());
    if (language === current) return;
    log.info(`The language changed from ${current} to ${language}`);
    const wanted = directionOf(language);
    if (Platform.OS === 'android') {
      pin(wanted);
      if (wanted !== runningDirection()) storage.set(WANTED_KEY, wanted);
    }
    reload(`Language ${language}`);
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getReloadState(): ReloadState {
  return reloadState;
}

/**
 * Whether the root layout should render nothing, because a reload for the direction or the
 * language is on its way. A refused reload is retried once; a second refusal shows the app as it
 * is, with a warning, rather than leaving the splash screen up.
 */
export function useDirectionReloadPending(): boolean {
  const state = useSyncExternalStore(subscribe, getReloadState);
  useEffect(() => {
    if (state !== 'failed') return;
    if (!retried) {
      retried = true;
      reload('Layout direction, retried');
      return;
    }
    log.warn('The reload for the layout direction was refused twice');
    retried = false;
    storage.remove(WANTED_KEY);
    SplashScreen.hideAsync().catch(() => undefined);
    setReloadState('none');
  }, [state]);
  return state !== 'none';
}

/** Resets the module's state between tests. */
export function resetDirectionForTests(): void {
  appState?.remove();
  appState = undefined;
  reloadState = 'none';
  retried = false;
  listeners.clear();
}
