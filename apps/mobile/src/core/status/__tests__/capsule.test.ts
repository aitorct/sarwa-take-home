import {
  Capsule,
  initialCapsule,
  isStale,
  reduceCapsule,
  type CapsuleEvent,
  type CapsuleState,
  type CapsuleTimings,
} from '../capsule';
import type { Health, Problem } from '../health';

const TIMINGS: CapsuleTimings = { minDwellMs: 1000, liveConfirmMs: 1500, refreshNoticeMs: 3000 };
const WAITING: Health = { healthy: false, problem: undefined };
const HEALTHY: Health = { healthy: true, problem: undefined };
const problem = (kind: Problem): Health => ({ healthy: false, problem: kind });

/** Runs events in order and returns every state, so a test can read the timeline. */
function run(events: CapsuleEvent[], start: Health = HEALTHY) {
  let state = initialCapsule(start, 0);
  const states: CapsuleState[] = [];
  for (const event of events) {
    state = reduceCapsule(state, event, TIMINGS);
    states.push(state);
  }
  return { state, states };
}

const health = (h: Health, now: number): CapsuleEvent => ({ type: 'health', health: h, now });
const tick = (now: number): CapsuleEvent => ({ type: 'tick', now });
const notice = (now: number): CapsuleEvent => ({ type: 'notice', now });
const fullScreen = (on: boolean, now: number): CapsuleEvent => ({ type: 'fullScreen', on, now });

describe('reduceCapsule', () => {
  it('enters at once from hidden, and marks prices stale', () => {
    const { state } = run([health(problem('reconnecting'), 3000)]);
    expect(state.message).toBe('reconnecting');
    expect(isStale(state)).toBe(true);
  });

  it('swaps one connection state for another only after the minimum dwell', () => {
    const { states } = run([
      health(problem('reconnecting'), 3000),
      health(problem('unreachable'), 3500),
      tick(4000),
    ]);
    expect(states[1]).toMatchObject({ message: 'reconnecting', wakeAt: 4000 });
    expect(states[2]).toMatchObject({ message: 'unreachable' });
    expect(states[2]!.announcement).toEqual({ key: 'cantReachMarket', id: 1 });
  });

  it('shows "Live" after a problem, clears the marks with it, holds it, then leaves', () => {
    const { states } = run([
      health(problem('reconnecting'), 3000),
      health(HEALTHY, 4200),
      tick(5700),
    ]);
    expect(states[1]).toMatchObject({ message: 'live', wakeAt: 5700 });
    expect(isStale(states[1]!)).toBe(false);
    expect(states[2]!.message).toBeUndefined();
  });

  it('keeps a problem for the minimum dwell before "Live", with the marks until then', () => {
    const { states } = run([
      health(problem('reconnecting'), 3000),
      health(HEALTHY, 3200),
      tick(4000),
    ]);
    expect(states[1]).toMatchObject({ message: 'reconnecting', wakeAt: 4000 });
    expect(isStale(states[1]!)).toBe(true);
    expect(states[2]!.message).toBe('live');
    expect(isStale(states[2]!)).toBe(false);
  });

  it('holds "Live" through a drop within the grace period, then starts its hold again', () => {
    const { states } = run([
      health(problem('reconnecting'), 3000),
      health(HEALTHY, 4000),
      health(WAITING, 4500),
      tick(5500),
      health(HEALTHY, 6000),
      tick(7499),
      tick(7500),
    ]);
    expect(states[3]!.message).toBe('live');
    expect(states[4]).toMatchObject({ message: 'live', liveUntil: 7500 });
    expect(states[5]!.message).toBe('live');
    expect(states[6]!.message).toBeUndefined();
  });

  it('replaces "Live" with the problem when a drop outlasts the grace period', () => {
    const { states } = run([
      health(problem('reconnecting'), 3000),
      health(HEALTHY, 4000),
      health(WAITING, 4200),
      health(problem('reconnecting'), 7200),
    ]);
    expect(states[3]).toMatchObject({ message: 'reconnecting' });
    expect(isStale(states[3]!)).toBe(true);
  });

  it('lets "Couldn’t refresh" take the capsule, then returns to the connection state', () => {
    const { states } = run([health(problem('unreachable'), 10_000), notice(11_000), tick(14_000)]);
    expect(states[1]).toMatchObject({ message: 'refreshFailed', wakeAt: 14_000 });
    expect(isStale(states[1]!)).toBe(true);
    expect(states[1]!.announcement?.key).toBe('refreshFailed');
    expect(states[2]!.message).toBe('unreachable');
    // The problem was already announced in this outage.
    expect(states[2]!.announcement?.key).toBe('refreshFailed');
  });

  it('shows "Couldn’t refresh" from hidden, then hides again', () => {
    const { states } = run([notice(1000), tick(4000)]);
    expect(states[0]!.message).toBe('refreshFailed');
    expect(states[1]!.message).toBeUndefined();
  });

  it('hides while a full-screen state holds, keeps the marks, and announces when it appears', () => {
    const { states } = run([
      fullScreen(true, 0),
      health(problem('offline'), 3000),
      notice(3500),
      fullScreen(false, 5000),
    ]);
    expect(states[1]!.message).toBeUndefined();
    expect(isStale(states[1]!)).toBe(true);
    expect(states[1]!.announcement).toBeUndefined();
    // No data is on screen, so a failed refresh says nothing.
    expect(states[2]).toBe(states[1]);
    expect(states[3]!.message).toBe('offline');
    expect(states[3]!.announcement?.key).toBe('offline');
  });

  it('announces each message at most once in an outage', () => {
    const { state } = run([
      health(problem('offline'), 3000),
      health(problem('reconnecting'), 5000),
      health(problem('offline'), 7000),
      health(problem('reconnecting'), 9000),
      health(problem('offline'), 11_000),
    ]);
    expect(state.announcement).toEqual({ key: 'offline', id: 1 });
  });

  it('announces "Prices are live again" only after an announced problem', () => {
    const quiet = run([health(problem('reconnecting'), 3000), health(HEALTHY, 4000)]);
    expect(quiet.state.message).toBe('live');
    expect(quiet.state.announcement).toBeUndefined();

    const announced = run([health(problem('unreachable'), 10_000), health(HEALTHY, 12_000)]);
    expect(announced.state.announcement?.key).toBe('liveAgain');
  });

  it('announces "Prices are live" when the stream had never been live', () => {
    const { states } = run(
      [
        health(problem('connecting'), 3000),
        health(problem('unreachable'), 10_000),
        health(HEALTHY, 20_000),
      ],
      WAITING,
    );
    expect(states[2]!.message).toBe('live');
    expect(states[2]!.announcement?.key).toBe('live');
  });

  it('starts a new outage after "Live", announcing its problem again', () => {
    const { state } = run([
      health(problem('offline'), 3000),
      health(HEALTHY, 5000),
      tick(6500),
      health(problem('offline'), 20_000),
    ]);
    expect(state.message).toBe('offline');
    expect(state.announcement).toEqual({ key: 'offline', id: 3 });
  });

  it('changes nothing while health waits within the grace period', () => {
    const { states } = run([health(WAITING, 1000), health(WAITING, 2000)]);
    expect(states.map((state) => state.message)).toEqual([undefined, undefined]);
  });
});

describe('Capsule', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(0);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function setup() {
    let current: Health = HEALTHY;
    const listeners = new Set<() => void>();
    const capsule = new Capsule(
      {
        get: () => current,
        subscribe: (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
      },
      TIMINGS,
      () => Date.now(),
    );
    capsule.start();
    return {
      capsule,
      setHealth(next: Health) {
        current = next;
        for (const listener of listeners) listener();
      },
    };
  }

  it('runs its own deadlines and logs each message and announcement', () => {
    const { capsule, setHealth } = setup();
    setHealth(problem('unreachable'));
    expect(capsule.getView()).toMatchObject({ message: 'unreachable', stale: true });
    jest.advanceTimersByTime(500);
    setHealth(HEALTHY);
    expect(capsule.getView().message).toBe('unreachable');
    jest.advanceTimersByTime(500);
    expect(capsule.getView()).toMatchObject({ message: 'live', stale: false });
    jest.advanceTimersByTime(1500);
    expect(capsule.getView().message).toBeUndefined();
    expect(capsule.getLog().map((entry) => `${entry.kind}:${entry.key}`)).toEqual([
      'message:unreachable',
      'announcement:cantReachMarket',
      'message:live',
      'announcement:liveAgain',
      'message:hidden',
    ]);
  });

  it('hides while any full-screen hold remains', () => {
    const { capsule, setHealth } = setup();
    const releaseA = capsule.holdFullScreen();
    const releaseB = capsule.holdFullScreen();
    setHealth(problem('reconnecting'));
    expect(capsule.getView()).toMatchObject({ message: undefined, stale: true });
    releaseA();
    releaseA();
    expect(capsule.getView().message).toBeUndefined();
    releaseB();
    expect(capsule.getView().message).toBe('reconnecting');
  });

  it('posts "Couldn’t refresh" for its own duration', () => {
    const { capsule } = setup();
    capsule.postNotice();
    expect(capsule.getView().message).toBe('refreshFailed');
    jest.advanceTimersByTime(3000);
    expect(capsule.getView().message).toBeUndefined();
  });
});
