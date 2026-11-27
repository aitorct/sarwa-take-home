import { describe, expect, it } from 'vitest';

import { banner, createLogger, type BannerDetails } from './log.ts';

describe('createLogger', () => {
  it('writes only at or above its level', () => {
    const lines: string[] = [];
    const log = createLogger('warn', (line) => lines.push(line));
    log.info('socket opened');
    log.warn('switches on');
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^\d\d:\d\d:\d\d Warning: switches on$/);
  });

  it('writes nothing when silent', () => {
    const lines: string[] = [];
    createLogger('silent', (line) => lines.push(line)).error('failed');
    expect(lines).toEqual([]);
  });
});

describe('banner', () => {
  const details: BannerDetails = {
    port: 4000,
    host: '0.0.0.0',
    protocolVersion: 1,
    changed: [],
    addresses: ['192.168.1.20'],
    seed: 105,
    switches: '',
  };

  it('lists every address, the seed and the changed flags when listening on all interfaces', () => {
    const text = banner({ ...details, changed: ['PORT=4000'] });
    expect(text).toContain('Local:     http://localhost:4000');
    expect(text).toContain('Network:   http://192.168.1.20:4000');
    expect(text).toContain('Emulator:  http://10.0.2.2:4000, from the Android emulator');
    expect(text).toContain('Stream:    ws://localhost:4000/stream, protocol v1');
    expect(text).toContain('Seed:      105');
    expect(text).toContain('Flags:     PORT=4000');
  });

  it('says plainly when switches are on', () => {
    const text = banner({ ...details, changed: ['FAIL=list'], switches: 'FAIL=list' });
    expect(text).toContain('Switches:  FAIL=list. The app sees these until pnpm market reset.');
  });

  it('says when the server listens only on the loopback, which the emulator still reaches', () => {
    const text = banner({ ...details, host: '127.0.0.1' });
    expect(text).toContain('Listening: 127.0.0.1 only');
    expect(text).toContain('Local:     http://localhost:4000');
    expect(text).toContain('Emulator:  http://10.0.2.2:4000');
    expect(text).not.toContain('192.168.1.20');
    expect(text).toContain('all at their defaults');
  });

  it('names the interface instead of localhost when the server listens only on one', () => {
    const text = banner({ ...details, host: '192.168.1.20' });
    expect(text).toContain('Local:     http://192.168.1.20:4000');
    expect(text).toContain('Stream:    ws://192.168.1.20:4000/stream');
    expect(text).not.toContain('localhost');
    expect(text).not.toContain('10.0.2.2');
  });
});
