// The logos that failed this session, by URL, as plan 009, Decision 4, describes. A failed logo
// shows its monogram everywhere until prices are live again or the user pulls to refresh, so a
// recycled row, a tile or a title never retries it on its own, and a missing one (a 404) never
// retries in the session. Kept outside React, since Legend List keeps a component's state across
// recycling.
import { useSyncExternalStore } from 'react';

export type LogoFailure = {
  readonly url: string;
  /** The native loader's message, such as an HTTP status. */
  readonly message: string;
  /** The server answered 404, so the logo isn't retried in this session. */
  readonly missing: boolean;
};

/** Each failed URL, and whether it's missing. */
const failed = new Map<string, boolean>();
const listeners = new Set<() => void>();
const failureListeners = new Set<(failure: LogoFailure) => void>();

function notify() {
  for (const listener of listeners) listener();
}

/** Whether a load error means the file isn't there: both platforms' loaders name the status. */
export function isMissing(message: string): boolean {
  return /\b404\b/.test(message);
}

/** Records a failed load once, so every place showing that logo falls back to its monogram. */
export function recordLogoFailure(url: string, message: string): void {
  if (failed.has(url)) return;
  const failure = { url, message, missing: isMissing(message) };
  failed.set(url, failure.missing);
  notify();
  for (const listener of failureListeners) listener(failure);
}

export function hasLogoFailed(url: string): boolean {
  return failed.has(url);
}

/**
 * Lets every failed logo load again, except missing ones: called when prices are live again and on
 * pull to refresh, as failed data refetches (`ux-foundations.md`, section 1).
 */
export function retryFailedLogos(): void {
  let changed = false;
  for (const [url, missing] of failed) {
    if (missing) continue;
    failed.delete(url);
    changed = true;
  }
  if (changed) notify();
}

/** Calls the listener for each failure; the root layout logs them at `info`, as expected events. */
export function onLogoFailed(listener: (failure: LogoFailure) => void): () => void {
  failureListeners.add(listener);
  return () => failureListeners.delete(listener);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Whether the logo at this URL has failed, re-rendering only when that changes. */
export function useLogoFailed(url: string | undefined): boolean {
  return useSyncExternalStore(subscribe, () => url !== undefined && failed.has(url));
}

/** Forgets every failure, missing ones included: for tests and the gallery's cache control. */
export function resetFailedLogos(): void {
  if (failed.size === 0) return;
  failed.clear();
  notify();
}
