// Where the app finds the mock server, as plan 005, Decision 7, decides: an explicit
// EXPO_PUBLIC_API_URL first, then the host of Expo's dev server, then each platform's local
// default. Plan 004's probe found which hosts each device reaches.

/** The mock server's port, unless EXPO_PUBLIC_API_URL names another. */
export const DEFAULT_PORT = 4000;

/** The Android emulator's address for the machine it runs on. */
export const ANDROID_EMULATOR_HOST = '10.0.2.2';

export type ApiConfig = {
  /** The REST API's base URL, with no trailing slash, such as `http://192.168.1.20:4000`. */
  httpUrl: string;
  /** The socket's URL, such as `ws://192.168.1.20:4000/stream`. */
  streamUrl: string;
  /** Which rule chose the host. */
  source: 'override' | 'dev-server' | 'default';
  /** Set when EXPO_PUBLIC_API_URL was set but isn't an http or https URL, so it was ignored. */
  invalidOverride?: string;
};

export type ResolveInput = {
  platform: string;
  /** Expo's dev server as `host:port`, from `Constants.expoConfig.hostUri`; absent in release builds. */
  hostUri?: string | null;
  /** EXPO_PUBLIC_API_URL, inlined at bundle time. */
  override?: string;
};

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
// A scheme, a host with an optional port, and an optional path, with no query or fragment.
const HTTP_URL = /^(https?):\/\/([^/?#\s]+)(\/[^?#\s]*)?$/;

function fromBase(base: string, source: ApiConfig['source']): ApiConfig {
  const httpUrl = base.replace(/\/+$/, '');
  return { httpUrl, streamUrl: `${httpUrl.replace(/^http/, 'ws')}/stream`, source };
}

function fromHost(host: string, source: ApiConfig['source']): ApiConfig {
  return fromBase(`http://${host}:${DEFAULT_PORT}`, source);
}

/**
 * The host part of `host:port`. React Native's URL reads hosts only from http and https URLs,
 * and `hostUri` has no scheme, so this parses the string itself.
 */
function hostOf(hostUri: string): string | undefined {
  const value = hostUri.trim();
  if (value.startsWith('[')) {
    const end = value.indexOf(']');
    return end > 0 ? value.slice(0, end + 1) : undefined;
  }
  const host = value.split('/')[0]!.split(':')[0];
  return host || undefined;
}

export function resolveApiConfig({ platform, hostUri, override }: ResolveInput): ApiConfig {
  const explicit = override?.trim();
  let invalidOverride: string | undefined;
  if (explicit) {
    if (HTTP_URL.test(explicit)) return fromBase(explicit, 'override');
    invalidOverride = explicit;
  }

  const devHost = hostUri ? hostOf(hostUri) : undefined;
  const resolved = devHost
    ? // On Android, a loopback host means the development client was opened through
      // `adb reverse`, which forwards Metro's port but not the server's, so the emulator reaches
      // the server on its address for the machine instead.
      fromHost(
        platform === 'android' && LOOPBACK_HOSTS.has(devHost) ? ANDROID_EMULATOR_HOST : devHost,
        'dev-server',
      )
    : fromHost(platform === 'android' ? ANDROID_EMULATOR_HOST : 'localhost', 'default');

  return invalidOverride === undefined ? resolved : { ...resolved, invalidOverride };
}
