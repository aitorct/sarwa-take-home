import { networkInterfaces } from 'node:os';

import type { LogLevel } from './config.ts';

/**
 * One readable line per event: sockets opening and closing, switch changes, chaos. Requests log
 * only at `debug`, so the terminal stays quiet while the app prefetches.
 */
export type Logger = {
  readonly debug: (message: string) => void;
  readonly info: (message: string) => void;
  readonly warn: (message: string) => void;
  readonly error: (message: string) => void;
};

const LEVELS: readonly LogLevel[] = ['debug', 'info', 'warn', 'error', 'silent'];

const time = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

export function createLogger(
  level: LogLevel,
  write: (line: string) => void = (line) => process.stdout.write(`${line}\n`),
): Logger {
  const threshold = LEVELS.indexOf(level);
  const at =
    (messageLevel: Exclude<LogLevel, 'silent'>, tag: string) =>
    (message: string): void => {
      if (LEVELS.indexOf(messageLevel) < threshold) return;
      write(`${time.format(new Date())} ${tag}${message}`);
    };
  return {
    debug: at('debug', ''),
    info: at('info', ''),
    warn: at('warn', 'Warning: '),
    error: at('error', 'Error: '),
  };
}

/**
 * The machine's IPv4 addresses on its networks, which a phone on the same network can reach.
 * Link-local addresses, 169.254.x.x, are left out, because a phone can't use them.
 */
export function networkAddresses(): string[] {
  return Object.values(networkInterfaces())
    .flat()
    .filter((address) => address !== undefined && address.family === 'IPv4' && !address.internal)
    .map((address) => address!.address)
    .filter((address) => !address.startsWith('169.254.'));
}

export type BannerDetails = {
  readonly port: number;
  readonly host: string;
  readonly protocolVersion: number;
  readonly changed: readonly string[];
  readonly addresses: readonly string[];
  readonly seed: number;
  /** The switches that are on, such as `FAIL=list`, or an empty string. */
  readonly switches: string;
};

/** What the server prints when it starts: where to reach it, the seed, and every flag that isn't default. */
export function banner({
  port,
  host,
  protocolVersion,
  changed,
  addresses,
  seed,
  switches,
}: BannerDetails): string {
  const reachable = host === '0.0.0.0' || host === '::';
  const loopback = host === '127.0.0.1' || host === 'localhost' || host === '::1';
  // On every interface or the loopback, the machine reaches it on localhost; otherwise only on the
  // interface it listens on.
  const local = reachable || loopback ? 'localhost' : host;
  // The Android emulator reaches the Mac's loopback on 10.0.2.2.
  const emulator = reachable || loopback;
  const lines = [
    '',
    'Markets mock server',
    `  Local:     http://${local}:${port}`,
    ...(reachable
      ? addresses.map((address) => `  Network:   http://${address}:${port}`)
      : [`  Listening: ${host} only`]),
    ...(emulator ? [`  Emulator:  http://10.0.2.2:${port}, from the Android emulator`] : []),
    `  Stream:    ws://${local}:${port}/stream, protocol v${protocolVersion}`,
    `  Seed:      ${seed}`,
    `  Flags:     ${changed.length === 0 ? 'all at their defaults' : changed.join(' ')}`,
    ...(switches ? [`  Switches:  ${switches}. The app sees these until pnpm market reset.`] : []),
    '',
  ];
  return lines.join('\n');
}
