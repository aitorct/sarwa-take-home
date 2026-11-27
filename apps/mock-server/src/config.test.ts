import { describe, expect, it } from 'vitest';

import { ConfigError, readConfig } from './config.ts';

describe('readConfig', () => {
  it('uses the defaults when no flag is set', () => {
    expect(readConfig({})).toEqual({
      port: 4000,
      host: '0.0.0.0',
      logLevel: 'info',
      seed: 105,
      tickRate: 1,
      latencyMs: 150,
      switches: { fail: [], delay: {}, hide: [], stall: false, chaos: false },
      chaos: { disconnectMs: 30_000, dropRate: 0.05 },
      changed: [],
    });
  });

  it('reads flags, ignores empty ones, and lists those that differ from their defaults', () => {
    const config = readConfig({ PORT: '4001', HOST: '', LOG_LEVEL: 'info', PATH: '/usr/bin' });
    expect(config.port).toBe(4001);
    expect(config.host).toBe('0.0.0.0');
    expect(config.changed).toEqual(['PORT=4001']);
  });

  it('reads the market and latency flags', () => {
    const config = readConfig({ SEED: '7', TICK_RATE: '5', LATENCY_MS: '0' });
    expect([config.seed, config.tickRate, config.latencyMs]).toEqual([7, 5, 0]);
    expect(config.changed).toEqual(['SEED=7', 'TICK_RATE=5', 'LATENCY_MS=0']);
    expect(() => readConfig({ TICK_RATE: '0' })).toThrow(/TICK_RATE/);
  });

  it('reads the switches from their flags', () => {
    const config = readConfig({
      FAIL: 'list, history:1W',
      DELAY: 'list:5000,history:1D:3000',
      HIDE: 'PLD,NEE',
      STALL: '1',
      CHAOS: 'true',
    });
    expect(config.switches).toEqual({
      fail: ['list', 'history:1W'],
      delay: { list: 5000, 'history:1D': 3000 },
      hide: ['PLD', 'NEE'],
      stall: true,
      chaos: true,
    });
    expect(readConfig({ HIDE: '*' }).switches.hide).toEqual(['*']);
  });

  it.each([
    [{ FAIL: 'stocks' }, /FAIL/],
    [{ FAIL: 'history:2Y' }, /FAIL/],
    [{ DELAY: 'list' }, /DELAY entry "list"/],
    [{ DELAY: 'list:soon' }, /DELAY entry/],
    [{ DELAY: 'list:' }, /DELAY entry/],
    [{ HIDE: 'brk.b' }, /HIDE/],
    [{ STALL: 'maybe' }, /STALL/],
  ])('names an invalid switch: %j', (flags, message) => {
    expect(() => readConfig(flags)).toThrow(message);
  });

  it('names each invalid flag', () => {
    expect(() => readConfig({ PORT: 'eighty', LOG_LEVEL: 'loud' })).toThrow(ConfigError);
    expect(() => readConfig({ PORT: '70000' })).toThrow(/PORT/);
  });
});
