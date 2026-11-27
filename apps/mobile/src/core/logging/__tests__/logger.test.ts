import {
  createLogger,
  isLogLevel,
  RATE_LIMIT_MS,
  setLogLevel,
  setLogSink,
  type LogRecord,
} from '../logger';

describe('createLogger', () => {
  let records: LogRecord[];

  beforeEach(() => {
    jest.useFakeTimers();
    records = [];
    setLogSink((record) => records.push(record));
    setLogLevel('info');
  });

  afterEach(() => {
    setLogSink(null);
    jest.useRealTimers();
  });

  it('writes each level with its scope, from the threshold up', () => {
    const log = createLogger('realtime');
    log.debug('not written');
    log.info('connected', { url: 'ws://localhost:4000/stream' });
    log.warn('dropped a frame');
    log.error('failed');
    expect(records).toEqual([
      {
        level: 'info',
        scope: 'realtime',
        message: 'connected',
        details: { url: 'ws://localhost:4000/stream' },
      },
      { level: 'warn', scope: 'realtime', message: 'dropped a frame' },
      { level: 'error', scope: 'realtime', message: 'failed' },
    ]);
  });

  it('writes debug messages when the threshold allows them', () => {
    setLogLevel('debug');
    createLogger('api').debug('fetched');
    expect(records).toHaveLength(1);
  });

  it('writes a keyed message once per interval and counts the ones it skipped', () => {
    const log = createLogger('realtime');
    for (let i = 0; i < 5; i += 1) log.warn('invalid frame', undefined, { key: 'invalid' });
    expect(records).toHaveLength(1);
    jest.advanceTimersByTime(RATE_LIMIT_MS);
    log.warn('invalid frame', undefined, { key: 'invalid' });
    expect(records).toHaveLength(2);
    expect(records[1]).toMatchObject({ message: 'invalid frame', skipped: 4 });
    // Messages without a key, or with another key, are never limited.
    log.warn('other', undefined, { key: 'other' });
    log.warn('plain');
    log.warn('plain');
    expect(records).toHaveLength(5);
  });

  it('writes nothing in release builds', () => {
    const globals = globalThis as { __DEV__?: boolean };
    const wasDev = globals.__DEV__;
    const spies = (['info', 'warn', 'error', 'debug'] as const).map((method) =>
      jest.spyOn(console, method).mockImplementation(() => {}),
    );
    try {
      globals.__DEV__ = false;
      jest.isolateModules(() => {
        const release = jest.requireActual<typeof import('../logger')>('../logger');
        const log = release.createLogger('realtime');
        log.info('connected');
        log.error('failed');
      });
      for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    } finally {
      globals.__DEV__ = wasDev;
      for (const spy of spies) spy.mockRestore();
    }
  });
});

describe('isLogLevel', () => {
  it.each(['debug', 'info', 'warn', 'error'])('accepts %s', (level) => {
    expect(isLogLevel(level)).toBe(true);
  });

  it.each(['verbose', 'constructor', 'toString', '', undefined])('rejects %s', (value) => {
    expect(isLogLevel(value)).toBe(false);
  });
});
