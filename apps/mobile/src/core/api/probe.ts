// A temporary, development-only probe for plan 004, removed once its results are recorded. For
// each candidate host it fetches GET /assets and opens the socket from the app's own runtime, on
// Hermes, validating every payload with @markets/contracts, so plan 005's host resolution starts
// from known answers. Results go to the app's log, which Argent reads.
import { AssetListResponse, ServerMessage } from '@markets/contracts';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const PORT = 4000;
const TIMEOUT_MS = 5000;

function log(message: string): void {
  console.log(`[probe] ${Platform.OS} ${message}`);
}

async function probeHttp(host: string): Promise<void> {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`http://${host}:${PORT}/assets`, { signal: controller.signal });
    const parsed = AssetListResponse.safeParse(await response.json());
    log(
      `${host} http ${response.status} ${
        parsed.success
          ? `valid, ${parsed.data.assets.length} assets`
          : `INVALID: ${parsed.error.issues[0]?.message}`
      } in ${Date.now() - started} ms`,
    );
  } catch (error) {
    log(`${host} http FAILED after ${Date.now() - started} ms: ${String(error)}`);
  } finally {
    clearTimeout(timer);
  }
}

function probeSocket(host: string): Promise<void> {
  return new Promise((resolve) => {
    const started = Date.now();
    const seen: string[] = [];
    let invalid = 0;
    const socket = new WebSocket(`ws://${host}:${PORT}/stream`);
    let finished = false;
    const finish = (outcome: string) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      log(
        `${host} ws ${outcome} after ${Date.now() - started} ms; saw ${seen.join(', ') || 'nothing'}`,
      );
      socket.close();
      resolve();
    };
    const timer = setTimeout(() => finish('TIMED OUT'), TIMEOUT_MS);
    socket.onopen = () => socket.send(JSON.stringify({ v: 1, type: 'subscribe', ids: ['AAPL'] }));
    socket.onmessage = (event) => {
      const parsed = ServerMessage.safeParse(JSON.parse(String(event.data)));
      if (!parsed.success) {
        invalid++;
        return;
      }
      seen.push(parsed.data.type);
      if (seen.includes('snapshot') && seen.includes('quotes')) {
        finish(invalid === 0 ? 'valid' : `with ${invalid} INVALID messages`);
      }
    };
    socket.onerror = (event) =>
      finish(`FAILED: ${(event as { message?: string }).message ?? 'error'}`);
  });
}

// Lets a debugger run the probe again, such as with airplane mode on, without reloading the app.
(globalThis as { runServerProbe?: (hosts?: string[]) => void }).runServerProbe = (hosts) =>
  runServerProbe(hosts);

export function runServerProbe(extraHosts: readonly string[] = []): void {
  const hostUri = Constants.expoConfig?.hostUri;
  const devHost = hostUri?.split(':')[0];
  const candidates = [
    ...new Set(
      [
        'localhost',
        '127.0.0.1',
        Platform.OS === 'android' ? '10.0.2.2' : undefined,
        devHost,
        ...extraHosts,
      ].filter((host): host is string => host !== undefined),
    ),
  ];
  log(
    `hostUri=${hostUri ?? 'none'} linkingUri=${Constants.linkingUri} candidates=${candidates.join(',')}`,
  );
  void (async () => {
    for (const host of candidates) {
      await probeHttp(host);
      await probeSocket(host);
    }
    log('done');
  })();
}
