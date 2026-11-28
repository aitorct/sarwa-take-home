// What the status capsule shows, as docs/design/motion.md, section 4.9, and
// docs/design/ux-foundations.md, section 5.3, describe, with plan 005, Decision 4's choices. A
// pure reducer turns health, notices and the full-screen flag into the capsule's message, the
// stale marks and the screen-reader announcements; a small driver keeps it current. The
// capsule's component, in plan 006, renders it from `ui`, so the reducer returns keys, never text.
import type { Health, Problem } from './health';

export type ConnectionMessage = Problem | 'live';
export type CapsuleMessage = ConnectionMessage | 'refreshFailed';

/** Whether the capsule shows a connection problem, rather than "Live" or "Couldn't refresh". */
export function showsProblem(message: CapsuleMessage | undefined): boolean {
  return message !== undefined && message !== 'live' && message !== 'refreshFailed';
}
/** Keys in the `common` namespace's `announce` group. */
export type Announcement = 'offline' | 'cantReachMarket' | 'refreshFailed' | 'live' | 'liveAgain';

/** The motion tokens the capsule follows, passed in from ui/motion by the root layout. */
export type CapsuleTimings = {
  /** The shortest time a connection state stays: `delay.capsuleMinDwell`. */
  minDwellMs: number;
  /** How long "Live" shows: `delay.liveConfirm`. */
  liveConfirmMs: number;
  /** How long "Couldn't refresh" shows: `delay.refreshNotice`. */
  refreshNoticeMs: number;
};

export type CapsuleState = Readonly<{
  health: Health;
  /** The connection layer: what the capsule shows when no notice covers it and it isn't hidden. */
  shown: ConnectionMessage | undefined;
  shownAt: number;
  /** When "Live" leaves; undefined while a drop holds it. */
  liveUntil: number | undefined;
  noticeUntil: number | undefined;
  fullScreen: boolean;
  /** Whether the stream has ever been healthy, and whether it had when this outage began. */
  everHealthy: boolean;
  outageAfterLive: boolean;
  /** Announcements made in this outage, from the first problem shown to "Live". */
  announced: readonly Announcement[];
  /** What the capsule actually shows: hidden, the notice, or the connection layer. */
  message: CapsuleMessage | undefined;
  /** The latest announcement, numbered so each one is heard once. */
  announcement: Readonly<{ key: Announcement; id: number }> | undefined;
  /** When the state next changes on its own. */
  wakeAt: number | undefined;
}>;

export type CapsuleEvent =
  | { type: 'health'; health: Health; now: number }
  | { type: 'notice'; now: number }
  | { type: 'fullScreen'; on: boolean; now: number }
  | { type: 'tick'; now: number };

const PROBLEMS = new Set<string>(['connecting', 'reconnecting', 'offline', 'unreachable']);

export function isProblem(message: CapsuleMessage | undefined): message is Problem {
  return message !== undefined && PROBLEMS.has(message);
}

export function initialCapsule(health: Health, now: number): CapsuleState {
  return {
    health,
    shown: undefined,
    shownAt: now,
    liveUntil: undefined,
    noticeUntil: undefined,
    fullScreen: false,
    everHealthy: health.healthy,
    outageAfterLive: false,
    announced: [],
    message: undefined,
    announcement: undefined,
    wakeAt: undefined,
  };
}

/** Prices are stale while the capsule's connection state is a problem, hidden or covered or not. */
export function isStale(state: CapsuleState): boolean {
  return isProblem(state.shown);
}

function announce(state: CapsuleState, key: Announcement, once: boolean): CapsuleState {
  if (once && state.announced.includes(key)) return state;
  return {
    ...state,
    announced: once ? [...state.announced, key] : state.announced,
    announcement: { key, id: (state.announcement?.id ?? 0) + 1 },
  };
}

function settle(input: CapsuleState, now: number, timings: CapsuleTimings): CapsuleState {
  let state: CapsuleState = input;
  const { healthy, problem } = state.health;
  if (healthy && !state.everHealthy) state = { ...state, everHealthy: true };
  if (state.noticeUntil !== undefined && now >= state.noticeUntil) {
    state = { ...state, noticeUntil: undefined };
  }

  // "Live" holds while a drop is within the grace period, and its hold starts again on recovery.
  if (state.shown === 'live') {
    if (!healthy && !problem) state = { ...state, liveUntil: undefined };
    else if (healthy && state.liveUntil === undefined) {
      state = { ...state, liveUntil: now + timings.liveConfirmMs };
    }
  }

  let desired: ConnectionMessage | undefined = state.shown;
  if (problem) desired = problem;
  else if (healthy) {
    if (isProblem(state.shown)) desired = 'live';
    else if (state.shown === 'live' && state.liveUntil !== undefined && now >= state.liveUntil) {
      desired = undefined;
    }
  }

  let wakeAt: number | undefined;
  if (desired !== state.shown) {
    const canSwap = state.shown === undefined || now >= state.shownAt + timings.minDwellMs;
    if (canSwap) {
      const startsOutage = isProblem(desired) && !isProblem(state.shown);
      state = {
        ...state,
        shown: desired,
        shownAt: now,
        liveUntil: desired === 'live' ? now + timings.liveConfirmMs : undefined,
        ...(startsOutage ? { outageAfterLive: state.everHealthy, announced: [] } : {}),
      };
    } else {
      wakeAt = state.shownAt + timings.minDwellMs;
    }
  }

  const message: CapsuleMessage | undefined = state.fullScreen
    ? undefined
    : state.noticeUntil !== undefined
      ? 'refreshFailed'
      : state.shown;
  if (message !== state.message) {
    state = { ...state, message };
    if (message === 'offline') state = announce(state, 'offline', true);
    else if (message === 'unreachable') state = announce(state, 'cantReachMarket', true);
    else if (
      message === 'live' &&
      (state.announced.includes('offline') || state.announced.includes('cantReachMarket'))
    ) {
      state = announce(state, state.outageAfterLive ? 'liveAgain' : 'live', true);
    }
  }

  const deadlines = [wakeAt, state.noticeUntil];
  if (state.shown === 'live' && state.liveUntil !== undefined) deadlines.push(state.liveUntil);
  const future = deadlines.filter((at): at is number => at !== undefined && at > now);
  return { ...state, wakeAt: future.length > 0 ? Math.min(...future) : undefined };
}

/** The capsule's state after `event`, as a pure function. */
export function reduceCapsule(
  state: CapsuleState,
  event: CapsuleEvent,
  timings: CapsuleTimings,
): CapsuleState {
  switch (event.type) {
    case 'health':
      return settle({ ...state, health: event.health }, event.now, timings);
    case 'notice': {
      // With a full-screen state there's no data on screen, so a failed refresh says nothing.
      if (state.fullScreen) return state;
      const noticed = announce(
        { ...state, noticeUntil: event.now + timings.refreshNoticeMs },
        'refreshFailed',
        false,
      );
      return settle(noticed, event.now, timings);
    }
    case 'fullScreen':
      return settle({ ...state, fullScreen: event.on }, event.now, timings);
    case 'tick':
      return settle(state, event.now, timings);
  }
}

export type CapsuleView = Readonly<{
  message: CapsuleMessage | undefined;
  stale: boolean;
  announcement: CapsuleState['announcement'];
}>;

/** A message the capsule showed, `hidden` when it left, or an announcement, with its time. */
export type CapsuleLogEntry = Readonly<
  /** `at` is wall-clock time, for the gallery's log. */
  | { at: number; kind: 'message'; key: CapsuleMessage | 'hidden' }
  | { at: number; kind: 'announcement'; key: Announcement }
>;

/** The parts of HealthMonitor the capsule reads. */
export interface HealthSource {
  get(): Health;
  subscribe(listener: () => void): () => void;
}

const LOG_SIZE = 12;

/** Keeps the capsule's state current as health, notices, the full-screen flag and time change. */
export class Capsule {
  #health: HealthSource;
  #timings: CapsuleTimings;
  #now: () => number;
  #state: CapsuleState;
  #view: CapsuleView;
  #log: readonly CapsuleLogEntry[] = [];
  #fullScreen = new Set<symbol>();
  #timer: ReturnType<typeof setTimeout> | undefined;
  #listeners = new Set<() => void>();
  #unsubscribe: (() => void) | undefined;

  constructor(health: HealthSource, timings: CapsuleTimings, now: () => number) {
    this.#health = health;
    this.#timings = timings;
    this.#now = now;
    this.#state = initialCapsule(health.get(), now());
    this.#view = this.#viewOf(this.#state);
  }

  getView(): CapsuleView {
    return this.#view;
  }

  /** The latest messages and announcements, newest last, for the gallery. */
  getLog(): readonly CapsuleLogEntry[] {
    return this.#log;
  }

  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  start(): void {
    if (this.#unsubscribe) return;
    this.#unsubscribe = this.#health.subscribe(() =>
      this.#dispatch({ type: 'health', health: this.#health.get(), now: this.#now() }),
    );
    this.#dispatch({ type: 'health', health: this.#health.get(), now: this.#now() });
  }

  stop(): void {
    this.#unsubscribe?.();
    this.#unsubscribe = undefined;
    clearTimeout(this.#timer);
    this.#timer = undefined;
  }

  /** Shows "Couldn't refresh", as a failed pull to refresh does. */
  postNotice(): void {
    this.#dispatch({ type: 'notice', now: this.#now() });
  }

  /** Hides the capsule while any full-screen state holds. Returns the function that releases it. */
  holdFullScreen(): () => void {
    const key = Symbol('full-screen');
    this.#fullScreen.add(key);
    this.#dispatch({ type: 'fullScreen', on: true, now: this.#now() });
    return () => {
      if (!this.#fullScreen.delete(key)) return;
      this.#dispatch({ type: 'fullScreen', on: this.#fullScreen.size > 0, now: this.#now() });
    };
  }

  #viewOf(state: CapsuleState): CapsuleView {
    return Object.freeze({
      message: state.message,
      stale: isStale(state),
      announcement: state.announcement,
    });
  }

  #dispatch(event: CapsuleEvent) {
    const previous = this.#state;
    const next = reduceCapsule(previous, event, this.#timings);
    this.#state = next;

    clearTimeout(this.#timer);
    this.#timer = undefined;
    if (next.wakeAt !== undefined) {
      this.#timer = setTimeout(
        () => this.#dispatch({ type: 'tick', now: this.#now() }),
        Math.max(0, next.wakeAt - this.#now()),
      );
    }

    const entries: CapsuleLogEntry[] = [];
    if (next.message !== previous.message) {
      entries.push({ at: Date.now(), kind: 'message', key: next.message ?? 'hidden' });
    }
    if (next.announcement && next.announcement !== previous.announcement) {
      entries.push({ at: Date.now(), kind: 'announcement', key: next.announcement.key });
    }
    if (entries.length > 0) this.#log = [...this.#log, ...entries].slice(-LOG_SIZE);

    const view = this.#viewOf(next);
    if (
      view.message === this.#view.message &&
      view.stale === this.#view.stale &&
      view.announcement === this.#view.announcement &&
      entries.length === 0
    ) {
      return;
    }
    this.#view = view;
    for (const listener of this.#listeners) listener();
  }
}
