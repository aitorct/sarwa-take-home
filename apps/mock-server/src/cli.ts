// pnpm market: the development switches, and a socket's frames, without hand-written curl.
import {
  HEARTBEAT_INTERVAL_MS,
  PROTOCOL_VERSION,
  ServerMessage,
  type Quote,
  type SubscribeMessage,
} from '@markets/contracts';

import { parseTailArgs } from './cli-args.ts';
import { loadLocalEnv } from './config.ts';

// The same flags as the server, so a PORT set in apps/mock-server/.env reaches both.
loadLocalEnv();
const base = process.env.MARKET_URL ?? `http://localhost:${process.env.PORT ?? 4000}`;
const [command = 'help', ...args] = process.argv.slice(2);

const USAGE = `pnpm market <command>

  switches                Prints the switches
  switches '<json>'       Replaces them, such as '{"fail":["history:1W"],"delay":{"list":5000}}'
  reset                   Turns every switch off
  disconnect              Drops every socket, as a lost network would
  tail <ids> [--seconds N]
                          Subscribes to the ids and prints each frame, such as tail AAPL MSFT;
                          with --seconds, stops after N seconds and sums up what arrived

The server is ${base}; set MARKET_URL or PORT for another.`;

function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

async function call(
  method: 'GET' | 'PUT' | 'POST',
  path: string,
  body?: unknown,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(new URL(path, base), {
      method,
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    fail(`Can't reach the mock server at ${base}. Start it with pnpm server.`);
  }
  const text = await response.text();
  if (!response.ok) fail(`${method} ${path} answered ${response.status}: ${text}`);
  return JSON.parse(text);
}

// Local time, like the server's own log, so the two line up.
const clock = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  fractionalSecondDigits: 3,
  hour12: false,
});
const time = (ts: number) => clock.format(new Date(ts));
const prices = (quotes: readonly Quote[]) =>
  quotes.map((quote) => `${quote.id} ${quote.price}`).join('  ');

function describe(message: ServerMessage): string {
  switch (message.type) {
    case 'biggest_moves':
      return `Biggest moves: ${message.rise ?? '—'} / ${message.fall ?? '—'}`;
    case 'heartbeat':
      return `${time(message.ts)} heartbeat`;
    case 'snapshot':
      return `${time(Date.now())} snapshot   ${prices(message.quotes) || '(no known ids)'}`;
    case 'quotes':
      return `${time(Date.now())} quotes     ${prices(message.quotes)}`;
    case 'error':
      return `${time(Date.now())} error      ${message.code}: ${message.message}${message.ids ? ` (${message.ids.join(', ')})` : ''}`;
  }
}

async function tail(): Promise<void> {
  const parsed = parseTailArgs(args);
  if ('error' in parsed) fail(parsed.error);
  const { ids, seconds } = parsed;

  const url = new URL('/stream', base);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  const socket = new WebSocket(url);
  let openedAt = Date.now();
  let received = 0;
  const frameTimes: number[] = [];
  const heartbeatTimes: number[] = [];
  const changes = new Map<string, number>();
  const last = new Map<string, string>();

  let opened = false;
  let timedOut = false;
  socket.addEventListener('open', () => {
    opened = true;
    openedAt = Date.now();
    const subscribe: SubscribeMessage = { v: PROTOCOL_VERSION, type: 'subscribe', ids: [...ids] };
    socket.send(JSON.stringify(subscribe));
  });
  socket.addEventListener('message', (event) => {
    let json: unknown;
    try {
      json = JSON.parse(String(event.data));
    } catch {
      json = undefined;
    }
    const valid = ServerMessage.safeParse(json);
    if (!valid.success) {
      process.stdout.write(`Invalid message: ${String(event.data)}\n`);
      return;
    }
    const message = valid.data;
    received++;
    process.stdout.write(`${describe(message)}\n`);
    if (message.type === 'heartbeat') heartbeatTimes.push(Date.now());
    if (message.type === 'quotes') frameTimes.push(Date.now());
    if (message.type === 'quotes' || message.type === 'snapshot') {
      for (const quote of message.quotes) {
        if (last.has(quote.id) && last.get(quote.id) !== quote.price) {
          changes.set(quote.id, (changes.get(quote.id) ?? 0) + 1);
        }
        last.set(quote.id, quote.price);
      }
    }
  });
  /** Sums up what arrived, whether the tail ran its course or the socket closed early. */
  const summarize = () => {
    const elapsed = (Date.now() - openedAt) / 1000;
    if (received === 0) {
      process.stdout.write(`\nNothing arrived in ${elapsed.toFixed(1)} s.\n`);
      return;
    }
    const gaps = (times: readonly number[]) =>
      times.slice(1).map((at, index) => at - times[index]!);
    const longestHeartbeatGap = Math.max(0, ...gaps(heartbeatTimes));
    const meanFrameGap =
      gaps(frameTimes).reduce((sum, gap) => sum + gap, 0) / Math.max(1, frameTimes.length - 1);
    process.stdout.write(
      [
        '',
        `In ${elapsed.toFixed(1)} s: ${frameTimes.length} quote frames, about ${Math.round(meanFrameGap)} ms apart; ` +
          `${heartbeatTimes.length} heartbeats, at most ${longestHeartbeatGap} ms apart (every ${HEARTBEAT_INTERVAL_MS} ms expected)`,
        ...ids.map((id) => {
          const count = changes.get(id) ?? 0;
          return `  ${id}: ${count} price changes${count > 0 ? `, ${(elapsed / count).toFixed(1)} s apart on average` : ''}`;
        }),
        '',
      ].join('\n'),
    );
  };

  // A socket that drops after opening reports its close code. One that never opened was either
  // refused, which /health tells apart, or can't be reached at all.
  socket.addEventListener('error', () => {
    if (opened) return;
    if (timedOut) {
      // The time ran out before the socket opened, such as under a long DELAY=stream.
      process.stdout.write(`\nNothing arrived in ${seconds} s; the socket hadn't opened yet.\n`);
      process.exit(0);
    }
    void fetch(new URL('/health', base))
      .then((response) => response.ok)
      .catch(() => false)
      .then((up) =>
        fail(
          up
            ? `The mock server is up but refused the socket at ${url.href}. Is fail on for stream? Check pnpm market switches.`
            : `Can't reach the mock server at ${base}. Start it with pnpm server.`,
        ),
      );
  });
  socket.addEventListener('close', (event) => {
    // A socket that never opened is explained by the error handler.
    if (!opened) return;
    summarize();
    process.stdout.write(`Closed with code ${event.code}\n`);
    process.exit(0);
  });

  if (seconds !== undefined) {
    setTimeout(() => {
      timedOut = true;
      socket.close(1000);
    }, seconds * 1000);
  }
}

switch (command) {
  case 'switches': {
    if (args[0] === undefined) {
      process.stdout.write(`${JSON.stringify(await call('GET', '/dev/switches'), null, 2)}\n`);
      break;
    }
    let values: unknown;
    try {
      values = JSON.parse(args[0]);
    } catch {
      fail(`The switches are JSON, such as '{"fail":["history:1W"]}'`);
    }
    process.stdout.write(
      `${JSON.stringify(await call('PUT', '/dev/switches', values), null, 2)}\n`,
    );
    break;
  }
  case 'reset':
    await call('PUT', '/dev/switches', {});
    process.stdout.write('Every switch is off.\n');
    break;
  case 'disconnect': {
    const { dropped } = (await call('POST', '/dev/disconnect', {})) as { dropped: number };
    process.stdout.write(`Dropped ${dropped} ${dropped === 1 ? 'socket' : 'sockets'}.\n`);
    break;
  }
  case 'tail':
    await tail();
    break;
  default:
    process.stdout.write(`${USAGE}\n`);
}
