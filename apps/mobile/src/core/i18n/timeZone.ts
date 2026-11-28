// The device's time zone, which changes while the app runs, such as after a flight. It's read at
// launch and again each time the app returns to the foreground, which is when a change of zone
// reaches a phone's app; formatters take it explicitly, because Hermes fixes a formatter's zone
// when it's built (plan 007, Decision 16). expo-localization's calendar listener isn't part of its
// public API in SDK 58.
import { getCalendars } from 'expo-localization';
import { useSyncExternalStore } from 'react';
import { AppState, type NativeEventSubscription } from 'react-native';

function read(): string | undefined {
  return getCalendars()[0]?.timeZone ?? undefined;
}

let zone: string | undefined;
let appState: NativeEventSubscription | undefined;
const listeners = new Set<() => void>();

/** Reads the zone again, and tells listeners when it changed. */
export function refreshDeviceTimeZone(): void {
  const next = read();
  if (next === zone) return;
  zone = next;
  for (const listener of listeners) listener();
}

/** The device's IANA time zone, such as "Europe/Madrid", or undefined when it doesn't say. */
export function getDeviceTimeZone(): string | undefined {
  if (zone === undefined) zone = read();
  return zone;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!appState) {
    // Nothing listened while the app had no reader, so a change made meanwhile is read now.
    appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshDeviceTimeZone();
    });
    refreshDeviceTimeZone();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      appState?.remove();
      appState = undefined;
    }
  };
}

/** The device's time zone, re-rendering when it changes. */
export function useDeviceTimeZone(): string | undefined {
  return useSyncExternalStore(subscribe, getDeviceTimeZone);
}
