import {
  iconOpacity,
  iconScale,
  labelOpacity,
  nextArmed,
  releaseCommits,
  releaseVelocity,
  REVEAL,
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

describe('the action’s reveal', () => {
  it('shows the icon only once it fits: 0 up to 24 points, 1 from 40', () => {
    expect([0, 24, 32, 40, 60].map((offset) => iconOpacity(offset, 22 * 1.08))).toEqual([
      0, 0, 0.5, 1, 1,
    ]);
  });

  it('starts the icon later when larger text draws it wider than 24 points', () => {
    const wide = 22 * 1.08 * 1.3;
    expect(iconOpacity(wide - 0.1, wide)).toBe(0);
    expect(iconOpacity(wide + 8, wide)).toBeCloseTo(0.5);
  });

  it('shows the label once the revealed width holds it, after the icon, fully by 88 points', () => {
    // "Watch" at the default size, about 38 points wide.
    expect([39, 40, 46, 52].map((offset) => labelOpacity(offset, 38))).toEqual([0, 0, 0.5, 1]);
    // "Unwatch" at the largest text, about 68 points wide: nothing until it fits.
    expect(labelOpacity(67.9, 68)).toBe(0);
    expect(labelOpacity(80, 68)).toBe(1);
    // The widest label the action holds still shows fully at the threshold.
    expect(labelOpacity(SWIPE.width, 80)).toBe(1);
  });

  it('never shows a label or icon wider than the revealed width', () => {
    for (let width = 0; width <= 80; width += 4) {
      for (let offset = 0; offset <= 108; offset += 2) {
        if (labelOpacity(offset, width) > 0) expect(offset).toBeGreaterThan(width);
        if (iconOpacity(offset, width) > 0) expect(offset).toBeGreaterThan(width);
      }
    }
  });

  it('grows the icon with the offset from 1 at 56 points to 1.15 at 88, then holds', () => {
    const scales = [40, 56, 72, 80, 88, 108].map(iconScale);
    expect(scales[0]).toBe(1);
    expect(scales[1]).toBe(1);
    expect(scales[2]).toBeCloseTo(1.075);
    expect(scales[3]).toBeCloseTo(1.1125);
    expect(scales[4]).toBeCloseTo(REVEAL.armedScale);
    expect(scales[5]).toBeCloseTo(REVEAL.armedScale);
  });
});
