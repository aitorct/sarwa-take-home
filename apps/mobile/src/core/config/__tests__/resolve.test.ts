import { resolveApiConfig } from '../resolve';

describe('resolveApiConfig', () => {
  it.each([
    ['iOS on the dev server’s network address', 'ios', '192.168.71.93:8081', '192.168.71.93'],
    ['iOS on localhost', 'ios', 'localhost:8081', 'localhost'],
    ['Android on the network address', 'android', '192.168.71.93:8081', '192.168.71.93'],
    ['Android through adb reverse', 'android', 'localhost:8081', '10.0.2.2'],
    ['Android through adb reverse, by IP', 'android', '127.0.0.1:8081', '10.0.2.2'],
    ['a dev server without a port', 'ios', '192.168.1.20', '192.168.1.20'],
    ['an IPv6 host', 'ios', '[fe80::1]:8081', '[fe80::1]'],
  ])('%s', (_name, platform, hostUri, host) => {
    expect(resolveApiConfig({ platform, hostUri })).toEqual({
      httpUrl: `http://${host}:4000`,
      streamUrl: `ws://${host}:4000/stream`,
      source: 'dev-server',
    });
  });

  it.each([
    ['iOS', 'ios', 'localhost'],
    ['Android', 'android', '10.0.2.2'],
  ])(
    'falls back to the %s default with no dev server, as in release builds',
    (_name, platform, host) => {
      for (const hostUri of [undefined, null, '']) {
        expect(resolveApiConfig({ platform, hostUri })).toEqual({
          httpUrl: `http://${host}:4000`,
          streamUrl: `ws://${host}:4000/stream`,
          source: 'default',
        });
      }
    },
  );

  it('prefers EXPO_PUBLIC_API_URL, with its own port, path and scheme', () => {
    expect(
      resolveApiConfig({
        platform: 'android',
        hostUri: 'localhost:8081',
        override: 'http://192.168.1.20:4005/',
      }),
    ).toEqual({
      httpUrl: 'http://192.168.1.20:4005',
      streamUrl: 'ws://192.168.1.20:4005/stream',
      source: 'override',
    });
    expect(resolveApiConfig({ platform: 'ios', override: 'https://markets.example/api' })).toEqual({
      httpUrl: 'https://markets.example/api',
      streamUrl: 'wss://markets.example/api/stream',
      source: 'override',
    });
  });

  it('ignores an override that isn’t an http URL, and says so', () => {
    expect(
      resolveApiConfig({ platform: 'ios', hostUri: 'localhost:8081', override: 'localhost:4000' }),
    ).toEqual({
      httpUrl: 'http://localhost:4000',
      streamUrl: 'ws://localhost:4000/stream',
      source: 'dev-server',
      invalidOverride: 'localhost:4000',
    });
    expect(resolveApiConfig({ platform: 'ios', override: '  ' }).source).toBe('default');
  });
});
