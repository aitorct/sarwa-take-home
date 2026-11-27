import {
  nextArmed,
  releaseCommits,
  releaseVelocity,
  SWIPE,
  swipeOffset,
  swipeTravel,
  towardTrailing,
} from '../swipeMath';

describe('the swipe offset', () => {
  it('follows the finger 1:1 after the activation distance, from 0', () => {
    expect(swipeOffset(0)).toBe(0);
    expect(swipeOffset(SWIPE.activation)).toBe(0);
    expect(swipeOffset(SWIPE.activation + 40)).toBe(40);
    expect(swipeOffset(SWIPE.activation + SWIPE.width)).toBe(SWIPE.width);
  });

  it('resists past the action’s width, staying below 108 points after 10,000 points', () => {
    const past = swipeOffset(SWIPE.activation + SWIPE.width + 80);
    // 20 × (1 − e^−1) ≈ 12.6 points past the width.
    expect(past).toBeCloseTo(SWIPE.width + 12.64, 1);
    expect(swipeOffset(10_000)).toBeLessThan(SWIPE.width + SWIPE.overshoot);
    expect(swipeOffset(10_000)).toBeLessThan(108);
  });

  it('inverts to the travel that gives an offset, so a row caught mid-return resumes in place', () => {
    for (const offset of [0, 30, SWIPE.width, 95, 104]) {
      expect(swipeOffset(swipeTravel(offset))).toBeCloseTo(offset, 6);
    }
  });

  it('measures travel toward the trailing edge in either direction', () => {
    expect(towardTrailing(50, false)).toBe(50);
    expect(towardTrailing(-50, true)).toBe(50);
    expect(swipeOffset(towardTrailing(50, true))).toBe(0);
  });
});

describe('arming', () => {
  it('arms at the action’s width and disarms only below 80', () => {
    expect(nextArmed(false, 87.9)).toBe(false);
    expect(nextArmed(false, SWIPE.width)).toBe(true);
    expect(nextArmed(true, 84)).toBe(true);
    expect(nextArmed(true, SWIPE.disarm)).toBe(true);
    expect(nextArmed(true, 79.9)).toBe(false);
  });

  it('changes nothing for a finger trembling at the threshold, so no haptic repeats', () => {
    let armed = false;
    let changes = 0;
    for (const offset of [86, 88, 87, 88.5, 85, 87.5, 88, 81, 86]) {
      const next = nextArmed(armed, offset);
      if (next !== armed) changes += 1;
      armed = next;
    }
    // Armed once at 88, never disarmed above 80.
    expect(changes).toBe(1);
  });

  it('commits only an armed release, never a cancel', () => {
    expect(releaseCommits(true, false)).toBe(true);
    expect(releaseCommits(false, false)).toBe(false);
    expect(releaseCommits(true, true)).toBe(false);
  });
});

describe('the release velocity', () => {
  it('is the finger’s below the width, keeping only velocity toward home', () => {
    expect(releaseVelocity(-600, SWIPE.activation + 50)).toBe(-600);
    expect(releaseVelocity(600, SWIPE.activation + 50)).toBe(0);
  });

  it('scales by the resistance past the width', () => {
    // At the width the slope is 20 / 80 = 0.25.
    expect(releaseVelocity(-800, SWIPE.activation + SWIPE.width + 1e-9)).toBeCloseTo(-200, 3);
    expect(releaseVelocity(-800, SWIPE.activation + SWIPE.width + 80)).toBeCloseTo(
      -200 * Math.exp(-1),
      3,
    );
  });
});
