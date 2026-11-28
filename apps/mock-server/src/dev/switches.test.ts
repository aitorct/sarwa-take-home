import { describe, expect, it } from 'vitest';

import { NO_SWITCHES, Switches, SwitchValues, targetsFor } from './switches.ts';

describe('targetsFor', () => {
  it('matches the general target and the specific one', () => {
    expect(targetsFor('list')).toEqual(['*', 'list']);
    expect(targetsFor('history', '1W')).toEqual(['*', 'history', 'history:1W']);
    expect(targetsFor('history')).toEqual(['*', 'history']);
    expect(targetsFor('logos')).toEqual(['*', 'logos']);
  });

  it('accepts logos as a target, from the flags and at runtime', () => {
    expect(SwitchValues.parse({ fail: ['logos'], delay: { logos: 3000 } })).toMatchObject({
      fail: ['logos'],
      delay: { logos: 3000 },
    });
    expect(SwitchValues.safeParse({ fail: ['logo'] }).success).toBe(false);
  });
});

describe('Switches', () => {
  it('fails only the targets switched to fail', () => {
    const switches = new Switches({ ...NO_SWITCHES, fail: ['history:1W', 'detail'] });
    expect(switches.fails(targetsFor('history', '1W'))).toBe(true);
    expect(switches.fails(targetsFor('history', '1D'))).toBe(false);
    expect(switches.fails(targetsFor('detail'))).toBe(true);
    expect(switches.fails(targetsFor('list'))).toBe(false);
    expect(new Switches({ ...NO_SWITCHES, fail: ['*'] }).fails(targetsFor('stream'))).toBe(true);
    expect(
      new Switches({ ...NO_SWITCHES, fail: ['history'] }).fails(targetsFor('history', '5Y')),
    ).toBe(true);
  });

  it('delays by the longest delay that matches', () => {
    const switches = new Switches({ ...NO_SWITCHES, delay: { history: 1000, 'history:1W': 5000 } });
    expect(switches.delayFor(targetsFor('history', '1W'))).toBe(5000);
    expect(switches.delayFor(targetsFor('history', '1D'))).toBe(1000);
    expect(switches.delayFor(targetsFor('list'))).toBe(0);
  });

  it('hides the listed ids, or every one with *', () => {
    const some = new Switches({ ...NO_SWITCHES, hide: ['PLD'] });
    expect(some.isHidden('PLD')).toBe(true);
    expect(some.isHidden('AAPL')).toBe(false);
    expect(new Switches({ ...NO_SWITCHES, hide: ['*'] }).isHidden('AAPL')).toBe(true);
  });

  it('describes the switches that are on as flags', () => {
    expect(new Switches().describe()).toBe('');
    const switches = new Switches({
      fail: ['list'],
      delay: { 'history:1D': 3000 },
      hide: ['PLD'],
      stall: true,
      chaos: true,
    });
    expect(switches.describe()).toBe('FAIL=list DELAY=history:1D:3000 HIDE=PLD STALL=1 CHAOS=1');
  });
});

describe('SwitchValues', () => {
  it('turns off anything left out, and rejects unknown targets and fields', () => {
    expect(SwitchValues.parse({ stall: true })).toEqual({ ...NO_SWITCHES, stall: true });
    expect(SwitchValues.safeParse({ fail: ['stocks'] }).success).toBe(false);
    expect(SwitchValues.safeParse({ delay: { list: -1 } }).success).toBe(false);
    expect(SwitchValues.safeParse({ hide: ['aapl'] }).success).toBe(false);
    expect(SwitchValues.safeParse({ failing: ['list'] }).success).toBe(false);
  });
});
