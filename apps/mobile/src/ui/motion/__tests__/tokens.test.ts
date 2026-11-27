import { ReduceMotion } from 'react-native-reanimated';

import { SPRINGS, spring, timing, type SpringName } from '../tokens';

// The damping ratio each Android spring is built from, per docs/design/motion.md, section 2.
const ANDROID_DAMPING_RATIOS: Record<SpringName, number> = {
  pop: 0.6,
  settle: 0.9,
  swipeReturn: 0.9,
  digit: 1,
  capsule: 0.9,
};

describe('springs', () => {
  it.each(Object.entries(ANDROID_DAMPING_RATIOS))(
    'Android %s matches Compose: damping = 2 × ratio × √(stiffness × mass)',
    (name, ratio) => {
      const { stiffness, damping, mass } = SPRINGS.android[name as SpringName];
      expect(mass).toBe(1);
      expect(damping).toBeCloseTo(2 * ratio * Math.sqrt(stiffness! * mass!), -0.5);
    },
  );

  it.each(Object.keys(SPRINGS.ios))('iOS %s uses a duration and a damping ratio only', (name) => {
    const token = SPRINGS.ios[name as SpringName];
    expect(token.duration).toBeGreaterThan(0);
    expect(token.dampingRatio).toBeGreaterThan(0);
    expect(token.stiffness).toBeUndefined();
    expect(token.damping).toBeUndefined();
  });

  it('never overshoots where the spec says so', () => {
    for (const platform of ['ios', 'android'] as const) {
      expect(SPRINGS[platform].digit.overshootClamping).toBe(true);
      expect(SPRINGS[platform].swipeReturn.overshootClamping).toBe(true);
    }
  });
});

describe('configs', () => {
  it('pass reduceMotion explicitly, so the app picks its own fallbacks', () => {
    expect(spring('pop').reduceMotion).toBe(ReduceMotion.Never);
    expect(timing(200, 'fade').reduceMotion).toBe(ReduceMotion.Never);
  });
});
